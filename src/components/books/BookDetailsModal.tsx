// src/components/books/BookDetailsModal.tsx
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import type { Book } from "@/api/bookApi";

interface BookDetailsModalProps {
  isOpen: boolean;
  book: Book | null;
  onClose: () => void;
}

const BookDetailsModal = ({
  isOpen,
  book,
  onClose,
}: BookDetailsModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  if (!isOpen || !book) return null;

  const formatPrice = (price: number | string): string => {
    const numPrice = typeof price === "string" ? parseFloat(price) : price;
    if (isNaN(numPrice)) {
      return "af0.00";
    }
    return `af${numPrice.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return t("books.na");
    }
  };

  const InfoRow = ({ label, value }: { label: string; value: any }) => (
    <div className="flex items-start border-b border-gray-100 py-3 last:border-0">
      <span className="w-1/3 text-sm font-medium text-gray-600">{label}</span>
      <span className="w-2/3 break-all text-sm text-gray-900">
        {value !== null && value !== undefined && value !== ""
          ? String(value)
          : "—"}
      </span>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="sticky top-0 rounded-t-xl border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {t("books.detailsModal.title")}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {t("books.detailsModal.subtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <svg
                className="h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          {/* Book Title Section */}
          <div className="mb-6 rounded-lg bg-blue-50 p-4">
            <h2 className="text-2xl font-bold text-blue-900">{book.name}</h2>
            {book.code && (
              <p className="mt-1 text-sm text-blue-700">
                {t("books.detailsModal.code")}:{" "}
                <span className="font-mono">{book.code}</span>
              </p>
            )}
          </div>

          {/* Main Info Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-gray-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("books.detailsModal.sections.basic")}
              </h4>
              <InfoRow
                label={t("books.detailsModal.fields.bookName")}
                value={book.name}
              />
              <InfoRow
                label={t("books.detailsModal.fields.code")}
                value={book.code}
              />
              <InfoRow
                label={t("books.detailsModal.fields.isbn")}
                value={book.isbn}
              />
              <InfoRow
                label={t("books.detailsModal.fields.level")}
                value={book.level}
              />
              <InfoRow
                label={t("books.detailsModal.fields.category")}
                value={book.category}
              />
              <InfoRow
                label={t("books.detailsModal.fields.levelOrder")}
                value={book.levelOrder}
              />
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("books.detailsModal.sections.academic")}
              </h4>
              <InfoRow
                label={t("books.detailsModal.fields.durationWeeks")}
                value={book.durationWeeks}
              />
              <InfoRow
                label={t("books.detailsModal.fields.passingScore")}
                value={book.passingScore + "%"}
              />
              <InfoRow
                label={t("books.detailsModal.fields.totalLessons")}
                value={book.totalLessons}
              />
              <InfoRow
                label={t("books.detailsModal.fields.totalHours")}
                value={book.totalHours}
              />
              <InfoRow
                label={t("books.detailsModal.fields.price")}
                value={formatPrice(book.bookPrice)}
              />
              <InfoRow
                label={t("books.detailsModal.fields.status")}
                value={
                  book.isActive
                    ? t("books.detailsModal.active")
                    : t("books.detailsModal.inactive")
                }
              />
            </div>
          </div>

          {/* Book Fee & Publisher */}
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("books.detailsModal.sections.bookFee")}
            </h4>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <InfoRow
                label={t("books.detailsModal.fields.bookFee")}
                value={book.bookFee}
              />
              <InfoRow
                label={t("books.detailsModal.fields.publisher")}
                value={book.publisher}
              />
            </div>
          </div>

          {/* Description */}
          {book.description && (
            <div className="mt-4 rounded-lg bg-gray-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("books.detailsModal.sections.description")}
              </h4>
              <p className="whitespace-pre-wrap text-sm text-gray-700">
                {book.description}
              </p>
            </div>
          )}

          {/* Timestamps */}
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("books.detailsModal.sections.system")}
            </h4>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <InfoRow
                label={t("books.detailsModal.fields.createdAt")}
                value={formatDate(book.createdAt)}
              />
              <InfoRow
                label={t("books.detailsModal.fields.updatedAt")}
                value={formatDate(book.updatedAt)}
              />
              <InfoRow
                label={t("books.detailsModal.fields.id")}
                value={book.id}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 rounded-b-xl border-t border-gray-200 bg-white px-6 py-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              {t("books.detailsModal.close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookDetailsModal;