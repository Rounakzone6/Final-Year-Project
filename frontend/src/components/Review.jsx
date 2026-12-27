import { useCallback, useContext, useEffect, useState } from "react";
import { FaUserCircle, FaStar, FaQuoteLeft } from "react-icons/fa";
import axios from "axios";
import AppContext from "@/contexts/AppContext";
import ReviewForm from "./ReviewForm";

const Review = ({ type, entityId }) => {
  const { backendUrl } = useContext(AppContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!backendUrl || !type || !entityId) return;
    try {
      setLoading(true);
      const response = await axios.get(`${backendUrl}/review`, {
        params: { type, id: entityId },
      });
      if (response.data.success) {
        setReviews(response.data.reviews || []);
      }
    } catch {
      // Keep UI usable when reviews endpoint is unavailable
    } finally {
      setLoading(false);
    }
  }, [backendUrl, type, entityId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleReviewAdded = (newReview) => {
    if (newReview) {
      setReviews((prev) => [newReview, ...prev]);
    } else {
      loadReviews();
    }
    setShowForm(false);
  };

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="text-xl md:text-2xl font-black text-slate-900">
          Student Reviews
        </h2>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-2xl text-white text-sm font-bold cursor-pointer transition-colors"
        >
          {showForm ? "Cancel" : "Write a review"}
        </button>
      </div>

      {showForm && (
        <div className="mb-8">
          <ReviewForm
            type={type}
            entityId={entityId}
            onReviewAdded={handleReviewAdded}
          />
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 bg-slate-100 rounded-4xl animate-pulse"
            />
          ))}
        </div>
      ) : reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {reviews.map((item) => {
            const filledStars = Math.round(Number(item.rating) || 0);
            return (
              <div
                key={item._id}
                className="bg-white p-5 rounded-4xl border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-500 group relative"
              >
                <FaQuoteLeft className="absolute top-6 right-8 text-slate-100 text-4xl group-hover:text-blue-50 transition-colors" />
                <div className="flex gap-2 items-center mb-2">
                  <span className="font-bold text-sm text-slate-700">
                    {item.rating}
                  </span>
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <FaStar
                        key={i}
                        size={14}
                        className={
                          i < filledStars ? "text-amber-400" : "text-slate-200"
                        }
                      />
                    ))}
                  </div>
                </div>

                <p className="text-slate-600 leading-relaxed mb-3 relative z-10 italic">
                  "{item.comment}"
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
                    <FaUserCircle size={28} />
                  </div>
                  <h4 className="font-black text-slate-900 text-sm">
                    {item.username}
                  </h4>
                </div>

                {item.tag && (
                  <div className="mt-3 pt-2 border-t border-slate-50">
                    <span className="text-xs font-bold text-blue-500/80">
                      {item.tag}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-500 font-medium">
          No reviews yet. Be the first student to share your experience!
        </div>
      )}
    </section>
  );
};

export default Review;
