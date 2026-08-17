import { useState } from 'react';
import { Star, CheckCircle2, ThumbsUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import ArtisanOnboardingForm from './components/UtomBot/ArtisanOnboardingForm';

const mockReviews = [
  { id: 1, author: 'David E.', text: 'Very professional, arrived on time.', rating: 5 },
  { id: 2, author: 'Mercy U.', text: 'Good job, but slightly expensive.', rating: 4 },
];

export default function Review() {
  const { artisanId } = useParams();
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const reviewUrl = `https://nnoutom.pages.dev/review/${artisanId}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="flex flex-col min-h-screen bg-akwa-light font-sans max-w-md mx-auto shadow-2xl pb-10 relative">
      {/* Header */}
      <header className="bg-white px-4 py-4 flex items-center justify-center shadow-sm z-10 sticky top-0">
        <h1 className="font-bold text-gray-900 text-lg">Leave a Review</h1>
        <Link to="/" className="absolute left-4 text-akwa-orange font-semibold text-sm">Cancel</Link>
      </header>

      <div className="p-5">
        {/* Artisan Info Card */}
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm text-center mb-6">
          <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-3 flex items-center justify-center text-gray-500 font-bold text-2xl">B</div>
          <h2 className="font-bold text-xl flex justify-center items-center gap-1">
            Bassey <CheckCircle2 size={16} className="text-blue-500" />
          </h2>
          <p className="text-gray-500 text-sm">Diesel Generator Mechanic</p>
        </div>

        {/* Rating Form */}
        {!submitted ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
            <h3 className="text-center font-bold text-gray-800 mb-4">How was the service?</h3>
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star 
                    size={40} 
                    className={`${(hovered || rating) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'} transition-colors`}
                  />
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit}>
              <textarea 
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-akwa-orange mb-4 min-h-[100px]"
                placeholder="Share more details about your experience (optional)"
              ></textarea>
              <button 
                type="submit" 
                disabled={rating === 0}
                className="w-full bg-akwa-orange text-white font-bold py-3 rounded-xl disabled:bg-orange-300 disabled:cursor-not-allowed transition-colors"
              >
                Submit Review
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ThumbsUp size={32} className="text-akwa-green" />
            </div>
            <h3 className="font-bold text-xl text-gray-900 mb-2">Thank You!</h3>
            <p className="text-gray-500 mb-6">Your feedback helps keep the Nno Utom community safe and reliable.</p>
            <Link to="/" className="text-akwa-orange font-bold">Return to Utom Bot</Link>
          </motion.div>
        )}

        <h3 className="font-bold text-gray-800 mb-3 px-1">Previous Reviews</h3>
        
        {/* Reviews List with Native Ads */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="font-bold text-sm text-gray-900">{mockReviews[0].author}</span>
              <div className="flex items-center gap-1">
                <Star size={12} className="text-yellow-400 fill-yellow-400" />
                <span className="text-xs font-bold">{mockReviews[0].rating}.0</span>
              </div>
            </div>
            <p className="text-gray-600 text-sm">{mockReviews[0].text}</p>
          </div>

          {/* Ad Injection */}
          <div className="bg-green-50 rounded-xl p-4 border-2 border-akwa-green shadow-sm">
            <div className="text-[10px] font-bold text-akwa-green uppercase tracking-wider mb-1 flex items-center gap-1"><CheckCircle2 size={10} /> Sponsored</div>
            <h4 className="font-bold text-gray-900 text-sm">Need a cleaner today?</h4>
            <p className="text-xs text-gray-600 mt-1 mb-2">Get 10% off your first home cleaning on Nno Utom.</p>
            <button className="w-full bg-white border border-akwa-green text-akwa-green font-bold py-1.5 rounded-lg text-xs">Claim Offer</button>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <span className="font-bold text-sm text-gray-900">{mockReviews[1].author}</span>
              <div className="flex items-center gap-1">
                <Star size={12} className="text-yellow-400 fill-yellow-400" />
                <span className="text-xs font-bold">{mockReviews[1].rating}.0</span>
              </div>
            </div>
            <p className="text-gray-600 text-sm">{mockReviews[1].text}</p>
          </div>
        </div>

        {/* QR Code and Artisan CTA */}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
          <h3 className="font-bold text-gray-800 mb-2">Artisan's QR Code</h3>
          <p className="text-xs text-gray-500 mb-4">Let customers scan this to leave a review easily.</p>
          <div className="flex justify-center mb-6">
            <div className="p-3 bg-white border border-gray-100 rounded-xl shadow-sm inline-block">
              <QRCodeSVG value={reviewUrl} size={150} level="M" />
            </div>
          </div>
          <hr className="border-gray-100 mb-6" />
          <h3 className="font-bold text-gray-900 mb-2">Are you an artisan?</h3>
          <p className="text-sm text-gray-600 mb-4">Get listed on Nno Utom and reach more customers in Uyo and Eket for free.</p>
          <button 
            onClick={() => setShowOnboarding(true)}
            className="w-full bg-[#1e293b] text-white font-bold py-3 rounded-xl transition-colors hover:bg-gray-800"
          >
            Join Nno Utom
          </button>
        </div>
      </div>

      {/* Registration Modal */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-5 overflow-y-auto max-h-[90vh]">
            <button 
              onClick={() => setShowOnboarding(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-gray-600 hover:bg-gray-200 transition-colors"
            >
              ✕
            </button>
            <h2 className="font-black text-xl text-gray-900 mb-4 pr-10">Register your business</h2>
            <ArtisanOnboardingForm onSuccess={() => setShowOnboarding(false)} />
          </div>
        </div>
      )}
    </div>

  );
}
