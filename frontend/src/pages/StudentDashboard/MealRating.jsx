import { useState } from "react";
import api, { getErrorMessage } from "../../api/axios";
import { useToast } from "../../hooks/useToast";
import { StarInput } from "../../components/ui/Stars";
import { Spinner } from "../../components/ui";

/** Rate-and-comment form posting to /api/feedback. Used on the overview and the feedback page. */
export default function MealRating({ title = "Rate the mess", description = "How was the food today?", onSubmitted, rows = 3 }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError("Choose a rating from 1 to 5 stars.");
    if (!comment.trim()) return setError("Add a short comment so the mess knows what to keep or change.");
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/api/feedback", { rating, comment: comment.trim() });
      setRating(0);
      setComment("");
      toast.success("Thanks — your feedback was sent");
      onSubmitted?.(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not send feedback"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card card-pad">
      <h2 className="section-title">{title}</h2>
      <p className="mt-0.5 mb-4 text-sm text-ink-3">{description}</p>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <StarInput value={rating} onChange={(n) => { setRating(n); setError(""); }} />
        <label htmlFor="meal-comment" className="sr-only">
          Comment
        </label>
        <textarea
          id="meal-comment"
          rows={rows}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you like, or what should change?"
          className="input"
        />
        {error && (
          <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full">
          {submitting && <Spinner />} {submitting ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </section>
  );
}
