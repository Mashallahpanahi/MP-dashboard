// src/components/other-expenses/DeleteOtherExpenseModal.tsx
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import type { OtherExpense } from "@/api/otherExpenseApi";

export interface DeleteOtherExpenseModalProps {
  isOpen: boolean;
  expense: OtherExpense | null;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isLoading: boolean;
}

const DeleteOtherExpenseModal = ({
  isOpen,
  expense,
  onClose,
  onConfirm,
  isLoading,
}: DeleteOtherExpenseModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  if (!isOpen || !expense) return null;

  const safeNumber = (value: number | string | null | undefined): number => {
    if (value === null || value === undefined || value === "") return 0;
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? 0 : num;
  };

  const formatCurrency = (
    amount: number | string | null | undefined,
  ): string => {
    const num = safeNumber(amount);
    return `af ${num.toFixed(2)}`;
  };

  // ✅ Safe confirm handler — awaits onConfirm and swallows rejections
  //    so the modal never gets stuck on an unhandled promise.
  const handleConfirm = async () => {
    if (isLoading) return;
    try {
      await onConfirm();
    } catch (err) {
      // Parent is responsible for surfacing the error message;
      // we just make sure the promise rejection doesn't go unhandled.
      console.error("Delete confirmation failed:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">
              {t("otherExpenses.deleteModal.title")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("otherExpenses.deleteModal.subtitle")}
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-700">
            <span className="font-medium">
              {t("otherExpenses.table.description")}:
            </span>{" "}
            {expense.description}
          </p>
          <p className="mt-1 text-sm text-gray-700">
            <span className="font-medium">
              {t("otherExpenses.table.amount")}:
            </span>{" "}
            <span className="font-semibold text-red-600">
              {formatCurrency(expense.amount)}
            </span>
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? t("common.deleting") : t("common.delete")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteOtherExpenseModal;
