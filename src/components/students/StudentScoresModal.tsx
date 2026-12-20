// src/components/students/StudentScoresModal.tsx
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import {
  useScoresByStudent,
  useDeleteStudentScore,
  type StudentScore,
} from "@/api/scoreApi";
import { useBooks, type Book } from "@/api/bookApi";
import { useTeachers, type Teacher } from "@/api/teacherApi";
import ScoreUpdateModal from "./ScoreUpdateModal";
import ScoreAddModal from "./ScoreAddModal";
// ✅ Shamsi formatter
import { formatShamsi } from "@/utils/dateConverter";

interface StudentScoresModalProps {
  isOpen: boolean;
  studentId: string | null;
  studentName: string;
  onClose: () => void;
}

const StudentScoresModal = ({
  isOpen,
  studentId,
  studentName,
  onClose,
}: StudentScoresModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Hooks replace getScoresByStudent + getBooks + getTeachers
  const {
    data: rawScores,
    loading,
    error: scoresError,
    refetch,
  } = useScoresByStudent(studentId ?? "", isOpen && !!studentId);

  const { data: rawBooks } = useBooks();
  const { data: rawTeachers } = useTeachers();

  // ✅ Delete hook
  const {
    remove: deleteStudentScore,
    loading: deletingId,
    error: deleteError,
  } = useDeleteStudentScore();
  // Normalize scores — hook may return raw array or { data: [...] }
  const scores: StudentScore[] = useMemo(() => {
    if (!rawScores) return [];
    return Array.isArray(rawScores) ? rawScores : [];
  }, [rawScores]);

  // ✅ Average total score (same formula as backend: sum / count-with-total)
  const average = useMemo(() => {
    const valid = scores
      .map((s) => {
        const v = s.totalScore;
        if (v === null || v === undefined) return null;
        const n = typeof v === "number" ? v : parseFloat(String(v));
        return isNaN(n) ? null : n;
      })
      .filter((n): n is number => n !== null);

    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, n) => acc + n, 0);
    return Number((sum / valid.length).toFixed(2));
  }, [scores]);

  const books: Book[] = Array.isArray(rawBooks) ? rawBooks : [];
  const teachers: Teacher[] = Array.isArray(rawTeachers) ? rawTeachers : [];

  // Local state
  const [success, setSuccess] = useState("");
  const [localError, setLocalError] = useState("");

  // Combined error
  const error = localError || scoresError || deleteError || "";

  // Update modal state
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [scoreToUpdate, setScoreToUpdate] = useState<StudentScore | null>(null);

  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false);

  // Delete state
  const [scoreToDelete, setScoreToDelete] = useState<StudentScore | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Refresh
  const fetchScoresAndData = () => {
    refetch();
  };

  // Handle Edit Click
  const handleEditClick = (score: StudentScore) => {
    setScoreToUpdate(score);
    setShowUpdateModal(true);
  };

  const handleCloseUpdateModal = () => {
    setShowUpdateModal(false);
    setScoreToUpdate(null);
  };

  const handleUpdateSuccess = () => {
    refetch();
  };

  // Handle Add Click
  const handleAddClick = () => {
    setShowAddModal(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
  };

  const handleAddSuccess = () => {
    refetch();
  };

  // Handle Delete Click
  const handleDeleteClick = (score: StudentScore) => {
    setScoreToDelete(score);
    setShowDeleteConfirm(true);
  };

  const handleCancelDelete = () => {
    setScoreToDelete(null);
    setShowDeleteConfirm(false);
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!scoreToDelete) return;

    setLocalError("");
    const ok = await deleteStudentScore(scoreToDelete.id);

    if (ok) {
      setSuccess(t("students.scoresModal.deleteSuccess"));
      setShowDeleteConfirm(false);
      setScoreToDelete(null);

      await refetch();

      setTimeout(() => setSuccess(""), 3000);
    } else {
      setShowDeleteConfirm(false);
      setScoreToDelete(null);
    }
  };

  const getBookName = (bookId: string) => {
    const book = books.find((b) => b.id === bookId);
    return book ? book.name : t("common.na");
  };

  const getTeacherName = (teacherId: string) => {
    const teacher = teachers.find((t) => t.id === teacherId);
    return teacher
      ? `${teacher.firstName} ${teacher.lastName}`
      : t("common.na");
  };

  const formatNumber = (value: any): string => {
    if (value === null || value === undefined || value === "") return "0.00";
    const num = typeof value === "number" ? value : parseFloat(value);
    if (isNaN(num)) return "0.00";
    return num.toFixed(2);
  };

  // ✅ Shamsi date — replaces toLocaleDateString
  const formatDate = (date: string) => {
    if (!date) return t("common.na");
    try {
      return formatShamsi(date, "YYYY/MM/DD");
    } catch {
      return t("students.scoresModal.invalidDate");
    }
  };

  const getScoreColor = (score: number): string => {
    if (score >= 80) return "text-green-600 font-bold";
    if (score >= 60) return "text-blue-600 font-bold";
    if (score >= 40) return "text-yellow-600 font-bold";
    return "text-red-600 font-bold";
  };

  // ✅ Result pill colors (DB values, unchanged)
  const getResultColor = (result: string | null | undefined): string => {
    switch (result) {
      case "Passed":
        return "bg-green-100 text-green-700";
      case "Failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  // ✅ Display-only label helper — DB value stays English
  const getResultLabel = (result: string | null | undefined): string => {
    switch (result) {
      case "Passed":
        return t("students.scoresModal.resultOptions.passed");
      case "Failed":
        return t("students.scoresModal.resultOptions.failed");
      case "Pending":
        return t("students.scoresModal.resultOptions.pending");
      case "In Progress":
        return t("students.scoresModal.resultOptions.inProgress");
      default:
        return result || t("common.na");
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          dir={isRtl ? "rtl" : "ltr"}
        >
          {/* Header */}
          <div className="mb-4 flex items-start justify-between border-b border-gray-200 pb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-semibold text-gray-900">
                  {t("students.scoresModal.title")}
                </h3>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                  {scores.length}
                </span>
                {/* ✅ Average badge */}
                {average !== null && (
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                    {t("students.scoresModal.avgBadge", {
                      value: average.toFixed(2),
                    })}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-gray-500">
                {t("students.scoresModal.subtitle", { name: studentName })}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <svg
                className="h-5 w-5"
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

          {/* Action Buttons */}
          <div className="mb-4 flex flex-wrap gap-3">
            <button
              onClick={handleAddClick}
              className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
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
              {t("students.scoresModal.buttons.addScore")}
            </button>

            <button
              onClick={fetchScoresAndData}
              disabled={loading}
              className="inline-flex items-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              {t("students.scoresModal.buttons.refresh")}
            </button>
          </div>

          {/* Success */}
          {success && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3">
              <div className="flex items-start gap-2">
                <svg
                  className="mt-0.5 h-5 w-5 text-green-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm font-medium text-green-700">{success}</p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-medium text-red-700">{error}</p>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
            </div>
          )}

          {/* Empty */}
          {!loading && scores.length === 0 && (
            <div className="rounded-lg bg-gray-50 p-8 text-center">
              <div className="mb-4 text-4xl">📊</div>
              <h4 className="text-lg font-semibold text-gray-900">
                {t("students.scoresModal.empty.title")}
              </h4>
              <p className="mt-2 text-sm text-gray-500">
                {t("students.scoresModal.empty.subtitle")}
              </p>
              <button
                onClick={handleAddClick}
                className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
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
                {t("students.scoresModal.buttons.addFirstScore")}
              </button>
            </div>
          )}

          {/* Scores Table */}
          {!loading && scores.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b border-gray-200">
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.book")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.teacher")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.midterm")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.final")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.total")}
                      </th>
                      {/* ✅ New Result column */}
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.result")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.date")}
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("students.scoresModal.table.actions")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {scores.map((score) => (
                      <tr key={score.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">
                            {getBookName(score.bookId)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900">
                            {getTeacherName(score.teacherId)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium text-gray-900">
                            {formatNumber(score.midtermScore)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium text-gray-900">
                            {formatNumber(score.finalScore)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-sm ${getScoreColor(
                              parseFloat(formatNumber(score.totalScore)),
                            )}`}
                          >
                            {formatNumber(score.totalScore)}
                          </span>
                        </td>
                        {/* ✅ Result pill */}
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getResultColor(
                              score.result,
                            )}`}
                          >
                            {getResultLabel(score.result)}
                          </span>
                        </td>
                        {/* ✅ Date — Shamsi */}
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-600">
                            {formatDate(score.date)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditClick(score)}
                              className="rounded bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100"
                            >
                              {t("common.edit")}
                            </button>

                            <button
                              onClick={() => handleDeleteClick(score)}
                              disabled={deletingId}
                              className="rounded bg-red-50 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingId
                                ? t("common.deleting")
                                : t("common.delete")}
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

          {/* Close Button */}
          <div className="mt-6 border-t border-gray-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              {t("common.close")}
            </button>
          </div>
        </div>
      </div>

      {/* Score Update Modal */}
      <ScoreUpdateModal
        isOpen={showUpdateModal}
        score={scoreToUpdate}
        onClose={handleCloseUpdateModal}
        onUpdate={handleUpdateSuccess}
      />

      {/* Score Add Modal */}
      <ScoreAddModal
        isOpen={showAddModal}
        studentId={studentId}
        studentName={studentName}
        onClose={handleCloseAddModal}
        onSuccess={handleAddSuccess}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && scoreToDelete && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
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
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {t("students.scoresModal.deleteConfirm.title")}
                </h3>
                <p className="text-sm text-gray-500">
                  {t("students.scoresModal.deleteConfirm.subtitle")}
                </p>
              </div>
            </div>

            <div className="mb-6 rounded-lg bg-gray-50 p-4">
              <p className="text-sm font-medium text-gray-900">
                {getBookName(scoreToDelete.bookId)}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {t("students.scoresModal.deleteConfirm.teacherLabel", {
                  name: getTeacherName(scoreToDelete.teacherId),
                })}
              </p>
              <p className="text-sm text-gray-500">
                {t("students.scoresModal.deleteConfirm.scoreSummary", {
                  midterm: formatNumber(scoreToDelete.midtermScore),
                  final: formatNumber(scoreToDelete.finalScore),
                  total: formatNumber(scoreToDelete.totalScore),
                })}
              </p>
            </div>

            <p className="mb-6 text-sm text-red-600">
              {t("students.scoresModal.deleteConfirm.warning")}
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCancelDelete}
                disabled={deletingId !== null}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingId !== null}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId
                  ? t("common.deleting")
                  : t("students.scoresModal.deleteConfirm.deleteButton")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default StudentScoresModal;
