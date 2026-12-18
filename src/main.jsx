// Nyx is named for the Greek goddess of night.
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import UpdateNotice from './components/UpdateNotice.jsx'
import './styles.css'
import './Midnight.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <UpdateNotice buildId={import.meta.env.VITE_NYX_BUILD_ID} />
    <App />
  </React.StrictMode>,
)
