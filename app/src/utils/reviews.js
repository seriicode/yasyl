const STORAGE_KEY = "yuusell_user_reviews";
export const REVIEWS_UPDATED_EVENT = "yuusell:reviews-updated";

export function getUserReviews() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addUserReview(review) {
  const next = [review, ...getUserReviews()];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(REVIEWS_UPDATED_EVENT, { detail: review }));
  return review;
}

export function scrollToReviews() {
  const el = document.getElementById("reviews");
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}
