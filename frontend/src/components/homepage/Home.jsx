import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './Home.css'

// Leaflet's default marker icon breaks with bundlers — point it at the CDN copy
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Haversine formula — gives straight-line distance between two lat/lng points in km
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// Rough travel time estimate — assume avg city speed of 30 km/h
function estimateTravelTime(km) {
  const minutes = Math.round((km / 30) * 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`
}

// Geocode a place name using the free Nominatim API (no key needed)
async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
  const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
  const data = await res.json()
  if (!data.length) return null
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), name: data[0].display_name }
}

export default function Home() {
  const navigate = useNavigate()
  const mapRef = useRef(null)       // the Leaflet map instance
  const mapDivRef = useRef(null)    // the DOM div the map attaches to
  const pickupMarkerRef = useRef(null)
  const dropMarkerRef = useRef(null)
  const routeLineRef = useRef(null)

  const [pickup, setPickup] = useState('')
  const [drop, setDrop] = useState('')
  const [result, setResult] = useState(null)   // { distance, time }
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectingFor, setSelectingFor] = useState(null) // 'pickup' | 'drop' | null

  const username = localStorage.getItem('username') || 'there'

  // Mount the map once
  useEffect(() => {
    if (mapRef.current) return // already initialised

    mapRef.current = L.map(mapDivRef.current).setView([20, 78], 5)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(mapRef.current)

    // Let the user click on the map to drop a pin for whichever field is active
    mapRef.current.on('click', (e) => {
      setSelectingFor((current) => {
        if (!current) return current
        const { lat, lng } = e.latlng
        const label = `${lat.toFixed(5)}, ${lng.toFixed(5)}`

        if (current === 'pickup') {
          setPickup(label)
          placeMarker('pickup', lat, lng)
        } else {
          setDrop(label)
          placeMarker('drop', lat, lng)
        }
        return null // done selecting
      })
    })

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  function placeMarker(which, lat, lng) {
    const map = mapRef.current
    if (!map) return

    if (which === 'pickup') {
      pickupMarkerRef.current?.remove()
      pickupMarkerRef.current = L.marker([lat, lng])
        .addTo(map)
        .bindPopup('Pickup')
        .openPopup()
    } else {
      dropMarkerRef.current?.remove()
      dropMarkerRef.current = L.marker([lat, lng])
        .addTo(map)
        .bindPopup('Drop-off')
        .openPopup()
    }
  }

  function drawRoute(lat1, lng1, lat2, lng2) {
    routeLineRef.current?.remove()
    routeLineRef.current = L.polyline(
      [[lat1, lng1], [lat2, lng2]],
      { color: '#667eea', weight: 3, dashArray: '8 6' }
    ).addTo(mapRef.current)

    mapRef.current.fitBounds([[lat1, lng1], [lat2, lng2]], { padding: [60, 60] })
  }

  async function handleCalculate() {
    setError('')
    setResult(null)

    if (!pickup.trim() || !drop.trim()) {
      setError('Please enter both a pickup and drop location.')
      return
    }

    setLoading(true)
    try {
      // Try to geocode — if user typed "lat, lng" coords directly, parse those
      const parseCoord = (str) => {
        const parts = str.split(',').map((s) => parseFloat(s.trim()))
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          return { lat: parts[0], lng: parts[1], name: str }
        }
        return null
      }

      const fromCoord = parseCoord(pickup) || (await geocode(pickup))
      const toCoord = parseCoord(drop) || (await geocode(drop))

      if (!fromCoord) { setError(`Could not find "${pickup}". Try being more specific.`); return }
      if (!toCoord)   { setError(`Could not find "${drop}". Try being more specific.`); return }

      placeMarker('pickup', fromCoord.lat, fromCoord.lng)
      placeMarker('drop', toCoord.lat, toCoord.lng)
      drawRoute(fromCoord.lat, fromCoord.lng, toCoord.lat, toCoord.lng)

      const km = haversineDistance(fromCoord.lat, fromCoord.lng, toCoord.lat, toCoord.lng)
      setResult({
        distance: km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`,
        time: estimateTravelTime(km),
      })
    } catch (err) {
      setError('Geocoding failed. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    const token = localStorage.getItem('token')
    if (token) {
      // Fire-and-forget — clear session on the server
      fetch('http://localhost:8080/api/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {})
    }
    localStorage.removeItem('token')
    localStorage.removeItem('username')
    navigate('/')
  }

  return (
    <div className="home-wrapper">
      {/* ── LEFT PANEL ── */}
      <div className="side-panel">
        <div className="panel-top">
          <div className="panel-greeting">
            <h2>Ride Planner</h2>
            <p>Hey, {username} 👋</p>
          </div>

          <div className="field-group">
            <label>Pickup location</label>
            <div className="input-row">
              <input
                type="text"
                placeholder="Type an address or click on the map"
                value={pickup}
                onChange={(e) => { setPickup(e.target.value); setError('') }}
              />
              <button
                className={`pin-btn ${selectingFor === 'pickup' ? 'active' : ''}`}
                title="Click on map to set pickup"
                onClick={() => setSelectingFor(selectingFor === 'pickup' ? null : 'pickup')}
              >
                📍
              </button>
            </div>
          </div>

          <div className="field-group">
            <label>Drop location</label>
            <div className="input-row">
              <input
                type="text"
                placeholder="Type an address or click on the map"
                value={drop}
                onChange={(e) => { setDrop(e.target.value); setError('') }}
              />
              <button
                className={`pin-btn ${selectingFor === 'drop' ? 'active' : ''}`}
                title="Click on map to set drop"
                onClick={() => setSelectingFor(selectingFor === 'drop' ? null : 'drop')}
              >
                🏁
              </button>
            </div>
          </div>

          {selectingFor && (
            <p className="map-hint">
              Click anywhere on the map to set your {selectingFor} point
            </p>
          )}

          {error && <p className="field-error">{error}</p>}

          <button className="calc-btn" onClick={handleCalculate} disabled={loading}>
            {loading ? 'Looking up…' : 'Calculate route'}
          </button>
        </div>

        {result && (
          <div className="result-card">
            <div className="result-row">
              <span className="result-icon">📏</span>
              <div>
                <p className="result-label">Distance</p>
                <p className="result-value">{result.distance}</p>
              </div>
            </div>
            <div className="result-divider" />
            <div className="result-row">
              <span className="result-icon">⏱</span>
              <div>
                <p className="result-label">Estimated travel time</p>
                <p className="result-value">{result.time}</p>
              </div>
            </div>
            <p className="result-note">
              Based on straight-line distance · avg city speed 30 km/h
            </p>
          </div>
        )}

        <button className="logout-btn" onClick={handleLogout}>
          Log out
        </button>
      </div>

      {/* ── MAP ── */}
      <div className="map-area" ref={mapDivRef} />
    </div>
  )
}
