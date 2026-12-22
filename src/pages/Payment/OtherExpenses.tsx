// src/pages/Payment/OtherExpenses.tsx
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import {
  useExpenseHistory,
  useTotalLastMonth,
  useDeleteOtherExpense,
  useOtherExpenseById,
} from "@/api/otherExpenseApi";
import type { OtherExpense, LastMonthTotal } from "@/api/otherExpenseApi";
import {
  AddOtherExpenseModal,
  UpdateOtherExpenseModal,
  DeleteOtherExpenseModal,
} from "@/components/other-expenses";
// ✅ Shamsi helpers
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";
import {
  formatShamsi,
  formatMiladiISO,
  convertToShamsi,
  SHAMSI_MONTHS,
} from "@/utils/dateConverter";

const OtherExpensesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Default date range: last 1 month (Miladi ISO for backend)
  const getDefaultDates = () => {
    const today = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(today.getMonth() - 1);

    return {
      fromDate: formatMiladiISO(oneMonthAgo),
      toDate: formatMiladiISO(today),
    };
  };

  const defaultDates = getDefaultDates();
  // ⚠️ fromDate / toDate kept as MILADI ISO for backend
  const [fromDate, setFromDate] = useState(defaultDates.fromDate);
  const [toDate, setToDate] = useState(defaultDates.toDate);

  // ✅ Track whether a search has been triggered (mirrors original fetchExpenses call)
  const [hasSearched, setHasSearched] = useState(true);

  // ✅ Range history hook (replaces getExpenseHistory + local state)
  const {
    data: historyData,
    loading,
    error: historyError,
    refetch: refetchHistory,
  } = useExpenseHistory(
    { fromDate, toDate },
    hasSearched && !!fromDate && !!toDate,
  );

  const expenses: OtherExpense[] = Array.isArray(historyData?.expenses)
    ? historyData!.expenses
    : [];
  const totalForRange = safeNumberStatic(historyData?.totalExpenses);

  // ✅ Last month total hook (replaces getTotalLastMonth + local state)
  const {
    data: lastMonthTotalData,
    loading: loadingTotal,
    refetch: refetchTotal,
  } = useTotalLastMonth();

  const lastMonthTotal: LastMonthTotal | null = lastMonthTotalData ?? null;

  // ✅ Delete hook (replaces deleteOtherExpense + deleteLoading state)
  const { remove: deleteOtherExpense, loading: deleteLoading } =
    useDeleteOtherExpense();

  const [localError, setLocalError] = useState("");
  const error = localError || historyError || "";

  // Delete state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<OtherExpense | null>(
    null,
  );

  // Update state — track ID, let the hook fetch fresh copy
  const [updateExpenseId, setUpdateExpenseId] = useState<string | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const { data: fetchedExpenseToUpdate } = useOtherExpenseById(
    updateExpenseId ?? "",
    !!updateExpenseId,
  );

  const expenseToUpdate: OtherExpense | null = updateExpenseId
    ? fetchedExpenseToUpdate?.id === updateExpenseId
      ? fetchedExpenseToUpdate
      : (expenses.find((e) => e.id === updateExpenseId) ?? null)
    : null;

  // Add state
  const [showAddModal, setShowAddModal] = useState(false);

  // ✅ Safe number conversion
  const safeNumber = (value: number | string | null | undefined): number => {
    if (value === null || value === undefined || value === "") return 0;
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? 0 : num;
  };

  // ✅ Currency now uses "af " prefix (was "$")
  const formatCurrency = (
    amount: number | string | null | undefined,
  ): string => {
    const num = safeNumber(amount);
    return `af ${num.toFixed(2)}`;
  };

  // ✅ Currency with comma separator (for total in range)
  const formatCurrencyWithCommas = (
    amount: number | string | null | undefined,
  ): string => {
    const num = safeNumber(amount);
    return `af ${num.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // ✅ Shamsi date — replaces toLocaleDateString
  const formatDate = (date: string): string => {
    if (!date) return t("common.na");
    try {
      return formatShamsi(date, "YYYY/MM/DD");
    } catch {
      return t("otherExpenses.invalidDate");
    }
  };

  // ✅ Convert "September 2026" (Miladi month name + year) to "سنبله 1405"
  const formatLastMonthLabel = (
    monthName: string | undefined,
    year: number | string | undefined,
  ): string => {
    if (!monthName || !year) return t("otherExpenses.lastMonthFallback");
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const monthNumber = monthNames.indexOf(monthName) + 1;
    if (!monthNumber) return `${monthName} ${year}`;

    try {
      const miladiMid = `${year}-${String(monthNumber).padStart(2, "0")}-15`;
      const sh = convertToShamsi(miladiMid);
      return `${SHAMSI_MONTHS[sh.month - 1]} ${sh.year}`;
    } catch {
      return `${monthName} ${year}`;
    }
  };

  // Handle date range change — triggers a re-fetch via the hook
  const handleDateRangeSearch = () => {
    if (fromDate > toDate) {
      setLocalError(t("otherExpenses.errors.fromBeforeTo"));
      return;
    }
    setLocalError("");
    setHasSearched(true);
    refetchHistory();
  };

  // Delete handlers
  const handleDeleteClick = (expense: OtherExpense) => {
    setExpenseToDelete(expense);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete?.id) {
      setLocalError(t("otherExpenses.errors.deleteFailed"));
      return;
    }

    setLocalError("");

    try {
      const result = await deleteOtherExpense(expenseToDelete.id);

      // Only an explicit `false` means failure.
      // If your hook returns `void`/`undefined` on success, we still treat it as success.
      if (result === false) {
        setLocalError(t("otherExpenses.errors.deleteFailed"));
        return;
      }

      setShowDeleteModal(false);
      setExpenseToDelete(null);
      refetchHistory();
      refetchTotal();
    } catch (err) {
      console.error("Delete expense failed:", err);
      setLocalError(t("otherExpenses.errors.deleteFailed"));
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setExpenseToDelete(null);
  };

  // Update handlers — open modal instantly, hook fetches fresh copy
  const handleUpdateClick = (expense: OtherExpense) => {
    setUpdateExpenseId(expense.id);
    setShowUpdateModal(true);
  };

  const handleUpdateSuccess = () => {
    refetchHistory();
    refetchTotal();
  };

  const handleCloseUpdate = () => {
    setShowUpdateModal(false);
    setUpdateExpenseId(null);
  };

  // Add handlers
  const handleAddClick = () => {
    setShowAddModal(true);
  };

  const handleAddSuccess = () => {
    refetchHistory();
    refetchTotal();
  };

  const handleCloseAdd = () => {
    setShowAddModal(false);
  };

  if (loading) {
    return (
      <div
        className="flex min-h-[400px] items-center justify-center"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-gray-500">
            {t("otherExpenses.loading")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t("otherExpenses.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("otherExpenses.subtitle")}
          </p>
        </div>
        <button
          onClick={handleAddClick}
          className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <svg
            className="mr-2 h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          {t("otherExpenses.buttons.addNew")}
        </button>
      </div>

      {/* ✅ Last Month Total Card */}
      <div className="mb-6">
        <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">
                {t("otherExpenses.lastMonthCard.totalLabel", {
                  month: formatLastMonthLabel(
                    lastMonthTotal?.month,
                    lastMonthTotal?.year,
                  ),
                })}
              </p>
              {loadingTotal ? (
                <div className="mt-2 h-8 w-32 animate-pulse rounded bg-gray-200" />
              ) : (
                <p className="mt-2 text-3xl font-bold text-blue-700">
                  {formatCurrencyWithCommas(lastMonthTotal?.totalExpenses || 0)}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {t("otherExpenses.lastMonthCard.expenseCount", {
                  count: lastMonthTotal?.count || 0,
                })}
              </p>
            </div>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <svg
                className="h-8 w-8 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ Date Range Filter */}
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-gray-700">
          {t("otherExpenses.filter.heading")}
        </h3>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">
              {t("otherExpenses.filter.fromDate")}
            </label>
            <ShamsiDatePicker
              value={fromDate}
              onChange={setFromDate}
              placeholder={t("otherExpenses.placeholders.date")}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">
              {t("otherExpenses.filter.toDate")}
            </label>
            <ShamsiDatePicker
              value={toDate}
              onChange={setToDate}
              placeholder={t("otherExpenses.placeholders.date")}
            />
          </div>
          <button
            onClick={handleDateRangeSearch}
            disabled={loading}
            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              className="mr-2 h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {t("otherExpenses.buttons.search")}
          </button>
          <div className="ml-auto rounded-lg border border-gray-200 bg-gray-50 px-4 py-2">
            <p className="text-xs text-gray-600">
              {t("otherExpenses.totalInRange.label")}
            </p>
            <p className="text-lg font-bold text-gray-900">
              {formatCurrencyWithCommas(totalForRange)}
            </p>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      )}

      {/* Empty State */}
      {expenses.length === 0 && !loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <div className="mb-4 text-4xl">💸</div>
          <h3 className="text-lg font-semibold text-gray-900">
            {t("otherExpenses.empty.title")}
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            {t("otherExpenses.empty.subtitle", {
              from: formatDate(fromDate),
              to: formatDate(toDate),
            })}
          </p>
          <button
            onClick={handleAddClick}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t("otherExpenses.buttons.addFirst")}
          </button>
        </div>
      )}

      {/* Expenses Table */}
      {expenses.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("otherExpenses.table.date")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("otherExpenses.table.description")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("otherExpenses.table.amount")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("otherExpenses.table.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="transition hover:bg-gray-50">
                    {/* ✅ Date — Shamsi */}
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-gray-900">
                        {formatDate(expense.date)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-900">
                        {expense.description}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-red-600">
                        {formatCurrencyWithCommas(expense.amount)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateClick(expense)}
                          className="inline-flex items-center rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100"
                        >
                          <svg
                            className="mr-1.5 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                          {t("common.edit")}
                        </button>
                        <button
                          onClick={() => handleDeleteClick(expense)}
                          disabled={deleteLoading}
                          className="inline-flex items-center rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <svg
                            className="mr-1.5 h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                          {t("common.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddOtherExpenseModal
        isOpen={showAddModal}
        onClose={handleCloseAdd}
        onSuccess={handleAddSuccess}
      />

      <UpdateOtherExpenseModal
        isOpen={showUpdateModal}
        expense={expenseToUpdate}
        onClose={handleCloseUpdate}
        onSuccess={handleUpdateSuccess}
      />

      <DeleteOtherExpenseModal
        isOpen={showDeleteModal}
        expense={expenseToDelete}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        isLoading={deleteLoading}
      />
    </div>
  );
};

// Helper used above to avoid circular dependency on `safeNumber` before it's defined
function safeNumberStatic(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? 0 : num;
}

export default OtherExpensesPage;
