import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import Review from './Review.tsx'
import QRGenerator from './QRGenerator.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/find/:slug" element={<App />} />
        <Route path="/review/:artisanId" element={<Review />} />
        <Route path="/qr" element={<QRGenerator />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
