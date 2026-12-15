// src/components/settings/BookFeeCard.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useActiveBooks, useUpdateBook, type Book } from "@/api/bookApi";

interface BookFeeCardProps {
  /**
   * The currently selected payment method.
   * When it is not "per_book", this card shows a friendly notice
   * instead of the books table.
   */
  paymentMethod?: string;
  /**
   * Route to the "Add Book" page.
   * Must be the ROUTE path defined in your <Route path="..."> config
   * (NOT a file path). Adjust if your route differs, e.g. "/books/add-book".
   */
  addBookPath?: string;
}

const BookFeeCard = ({
  paymentMethod,
  addBookPath = "/books/add",
}: BookFeeCardProps) => {
  const navigate = useNavigate();

  // ---------- data ----------
  const {
    data: booksData,
    loading,
    error: fetchError,
    refetch,
  } = useActiveBooks();

  const { update: updateBook, loading: saving } = useUpdateBook();

  const books: Book[] = Array.isArray(booksData) ? booksData : [];

  // ---------- local UI state ----------
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");
  const error = localError || fetchError || "";

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);

  const [formData, setFormData] = useState<{
    id: string;
    name: string;
    bookFee: number;
    durationWeeks: number;
  }>({
    id: "",
    name: "",
    bookFee: 0,
    durationWeeks: 0,
  });

  // ---------- helpers ----------
  const formatFee = (fee: any): string => {
    if (fee === undefined || fee === null || fee === "") return "0.00";
    const numFee = typeof fee === "string" ? parseFloat(fee) : fee;
    if (isNaN(numFee)) return "0.00";
    return numFee.toFixed(2);
  };

  const formatDuration = (weeks: any): string => {
    const n = Number(weeks);
    if (isNaN(n) || n <= 0) return "—";
    return `${n} week${n === 1 ? "" : "s"}`;
  };

  // ✅ Safe navigation helper (route path, not file path)
  const goToAddBook = () => {
    // Log to help you debug if it still doesn't work
    console.log("[BookFeeCard] navigating to:", addBookPath);
    navigate(addBookPath);
  };

  // ---------- handlers ----------
  const handleEdit = (book: Book) => {
    setEditingId(book.id);
    setFormData({
      id: book.id,
      name: book.name,
      bookFee:
        typeof book.bookFee === "string"
          ? parseFloat(book.bookFee)
          : book.bookFee,
      durationWeeks: book.durationWeeks || 0,
    });
    setShowEditForm(true);
    setLocalError("");
    setSuccess("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;

    if (!formData.bookFee || formData.bookFee <= 0) {
      setLocalError("Fee must be greater than 0");
      return;
    }

    setLocalError("");
    setSuccess("");

    const ok = await updateBook(editingId, {
      bookFee: String(formData.bookFee),
      durationWeeks: Number(formData.durationWeeks),
    });

    if (!ok) {
      setLocalError("Failed to update book fee");
      return;
    }

    setSuccess("Book fee updated successfully!");
    setTimeout(() => {
      setShowEditForm(false);
      setEditingId(null);
      setFormData({ id: "", name: "", bookFee: 0, durationWeeks: 0 });
      refetch();
      setSuccess("");
    }, 1500);
  };

  const handleCancel = () => {
    setShowEditForm(false);
    setEditingId(null);
    setFormData({ id: "", name: "", bookFee: 0, durationWeeks: 0 });
    setLocalError("");
    setSuccess("");
  };

  // ---------- loading ----------
  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
            <p className="mt-4 text-sm text-gray-500">Loading book fees...</p>
          </div>
        </div>
      </div>
    );
  }

  // ---------- gate: only "per_book" payment method ----------
  if (paymentMethod && paymentMethod !== "per_book") {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Book Fees</h3>
          <p className="mt-1 text-sm text-gray-500">
            Per-book fees are only applied when the payment method is set to{" "}
            <span className="font-medium text-gray-700">"Per Book"</span>.
          </p>
        </div>

        <div className="flex items-start gap-4 rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
            <svg
              className="h-5 w-5 text-blue-600"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-blue-900">
              Book fees are currently disabled
            </h4>
            <p className="mt-1 text-sm text-blue-700">
              To manage and apply per-book fees, switch your payment method to{" "}
              <span className="font-semibold">"Per Book"</span> in the payment
              settings above.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ---------- main render ----------
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Book Fees</h3>
          <p className="mt-1 text-sm text-gray-500">
            Each book has its own fee and duration, configured when the book is
            created.
          </p>
        </div>

        {/* Styled Add Book button */}
        <button
          type="button"
          onClick={goToAddBook}
          className="group inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <svg
            className="h-4 w-4 transition-transform group-hover:rotate-90"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
              clipRule="evenodd"
            />
          </svg>
          Add Book
        </button>
      </div>

      {/* Success */}
      {success && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3">
          <p className="text-sm font-medium text-green-700">{success}</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      )}

      {/* Edit form */}
      {showEditForm && editingId && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-gray-900">
              Edit Book Fee
            </h4>
            <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              Editing
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Book (read-only) */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Book
              </label>
              <input
                type="text"
                value={formData.name || "Unknown Book"}
                disabled
                className="w-full rounded-lg border border-gray-300 bg-gray-100 px-3 py-2 text-sm text-gray-600"
              />
              <p className="mt-1 text-xs text-gray-500">
                The book cannot be changed for an existing fee
              </p>
            </div>

            {/* Fee */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Fee (af) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="bookFee"
                value={formData.bookFee || ""}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    bookFee: e.target.value === "" ? 0 : Number(e.target.value),
                  }))
                }
                placeholder="Enter fee amount"
                min="0"
                step="0.01"
                required
                disabled={saving}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {/* Duration */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Duration (weeks)
              </label>
              <input
                type="number"
                name="durationWeeks"
                value={formData.durationWeeks || ""}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    durationWeeks:
                      e.target.value === "" ? 0 : Number(e.target.value),
                  }))
                }
                placeholder="Enter duration in weeks"
                min="0"
                step="1"
                disabled={saving}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="mt-1 text-xs text-gray-500">
                How long the book (and its fee) applies
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-3 border-t border-gray-200 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Update"}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Books table */}
      {books.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <svg
              className="h-6 w-6 text-gray-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-700">
            No active books yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Book fees appear here automatically once active books exist.
          </p>
          <button
            type="button"
            onClick={goToAddBook}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
            Add your first book
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Book
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Level Order
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Fee
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Duration
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Description
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{book.name}</p>
                        <p className="text-xs text-gray-500">
                          {book.code || "No code"}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex min-w-[2rem] items-center justify-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {book.levelOrder ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-gray-900">
                        af {formatFee(book.bookFee)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatDuration(book.durationWeeks)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {book.description || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {book.isActive ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                          <span className="mr-1 h-1.5 w-1.5 rounded-full bg-green-500" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                          <span className="mr-1 h-1.5 w-1.5 rounded-full bg-red-500" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleEdit(book)}
                        className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-100"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookFeeCard;
