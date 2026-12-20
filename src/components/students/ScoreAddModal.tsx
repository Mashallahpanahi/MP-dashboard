// src/components/students/ScoreAddModal.tsx
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import {
  useCreateStudentScore,
  useScoresByStudent,
  type CreateStudentScoreData,
} from "@/api/scoreApi";
import { useBooks, type Book } from "@/api/bookApi";
import { useTeachers, type Teacher } from "@/api/teacherApi";
import { useEnrollmentsByStudent } from "@/api/studentEnrollmentApi";
// ✅ Shamsi date picker + miladi helper
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";
import { formatMiladiISO } from "@/utils/dateConverter";

interface ScoreAddModalProps {
  isOpen: boolean;
  studentId: string | null;
  studentName: string;
  onClose: () => void;
  onSuccess?: () => void;
}

interface EnrolledBook {
  enrollmentId: string;
  bookId: string;
  bookName: string;
  teacherId: string;
  teacherName: string;
  status: string;
  startDate: string;
  time: string;
  hasScore: boolean;
}

// Handle both raw array and wrapped { data: [...] } responses
const normalizeArray = (x: any): any[] => {
  if (Array.isArray(x)) return x;
  if (x && typeof x === "object" && Array.isArray(x.data)) return x.data;
  return [];
};

const ScoreAddModal = ({
  isOpen,
  studentId,
  studentName,
  onClose,
  onSuccess,
}: ScoreAddModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Hooks replace every imperative fetch in the original
  const { data: rawBooks, loading: booksLoading } = useBooks();
  const { data: rawTeachers, loading: teachersLoading } = useTeachers();
  const { data: rawEnrollments, loading: enrollmentsLoading } =
    useEnrollmentsByStudent(studentId ?? "", isOpen && !!studentId);
  const { data: rawScores, loading: scoresLoading } = useScoresByStudent(
    studentId ?? "",
    isOpen && !!studentId,
  );

  // ✅ Create hook
  const {
    create: createStudentScore,
    loading: saving,
    error: createError,
  } = useCreateStudentScore();

  // Local UI state
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  const error = localError || createError || "";

  const loadingData =
    booksLoading || teachersLoading || enrollmentsLoading || scoresLoading;

  // Derived enrichment (matches original fetchData output)
  const [enrolledBooks, setEnrolledBooks] = useState<EnrolledBook[]>([]);
  const [availableBooks, setAvailableBooks] = useState<EnrolledBook[]>([]);

  // Prevents auto-fill from firing more than once per open
  const autoFilledRef = useRef(false);

  const [formData, setFormData] = useState<{
    bookId: string;
    teacherId: string;
    midtermScore: number | undefined;
    finalScore: number | undefined;
    totalScore: number;
    date: string;
    time: string;
    notes: string;
  }>({
    bookId: "",
    teacherId: "",
    midtermScore: undefined,
    finalScore: undefined,
    totalScore: 0,
    date: formatMiladiISO(new Date()),
    time: "",
    notes: "",
  });

  // ✅ Reset on open
  useEffect(() => {
    if (isOpen) {
      autoFilledRef.current = false;
      setLocalError("");
      setSuccess("");
      setFormData({
        bookId: "",
        teacherId: "",
        midtermScore: undefined,
        finalScore: undefined,
        totalScore: 0,
        date: formatMiladiISO(new Date()),
        time: "",
        notes: "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, studentId]);

  // ✅ Enrichment effect (matches original fetchData logic)
  useEffect(() => {
    if (!isOpen) return;

    const enrollmentsData = normalizeArray(rawEnrollments);
    const scoresArray = normalizeArray(rawScores);
    const booksArray = Array.isArray(rawBooks) ? rawBooks : [];
    const teachersArray = Array.isArray(rawTeachers) ? rawTeachers : [];

    const bookMap: Record<string, Book> = {};
    booksArray.forEach((b: Book) => {
      bookMap[b.id] = b;
    });

    const teacherMap: Record<string, Teacher> = {};
    teachersArray.forEach((t: Teacher) => {
      teacherMap[t.id] = t;
    });

    const enrolled: EnrolledBook[] = [];

    enrollmentsData.forEach((item: any) => {
      const enrollment = item.enrollment || item;
      if (!enrollment || !enrollment.id) return;

      const book = bookMap[enrollment.bookId];
      const teacher = teacherMap[enrollment.teacherId];
      if (!book) return;

      const hasScore = scoresArray.some(
        (s: any) => s.bookId === enrollment.bookId,
      );

      const enrollmentTime =
        enrollment.timetable ||
        enrollment.time ||
        enrollment.schedule ||
        enrollment.classTime ||
        "";

      enrolled.push({
        enrollmentId: enrollment.id,
        bookId: enrollment.bookId,
        bookName: book.name,
        teacherId: enrollment.teacherId,
        teacherName: teacher
          ? `${teacher.firstName} ${teacher.lastName}`
          : t("students.scoreAdd.unknownTeacher"),
        status: enrollment.status || "Studying",
        startDate: enrollment.startDate || new Date().toISOString(),
        time: enrollmentTime,
        hasScore,
      });
    });

    enrolled.sort(
      (a, b) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    );

    const available = enrolled.filter((e) => !e.hasScore);

    setEnrolledBooks(enrolled);
    setAvailableBooks(available);

    // Auto-fill only once per open
    if (available.length > 0 && !autoFilledRef.current) {
      autoFilledRef.current = true;
      const latest = available[0];
      setFormData((prev) => ({
        ...prev,
        bookId: latest.bookId,
        teacherId: latest.teacherId,
        date: formatMiladiISO(new Date()),
        time: latest.time || "",
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawEnrollments, rawScores, rawBooks, rawTeachers, isOpen]);

  // ✅ Auto-calculate total score
  useEffect(() => {
    const midterm = formData.midtermScore || 0;
    const final = formData.finalScore || 0;
    setFormData((prev) => ({
      ...prev,
      totalScore: midterm + final,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.midtermScore, formData.finalScore]);

  const handleBookChange = (bookId: string) => {
    const selected = enrolledBooks.find((eb) => eb.bookId === bookId);

    if (selected) {
      setFormData((prev) => ({
        ...prev,
        bookId,
        teacherId: selected.teacherId,
        time: selected.time || "",
        midtermScore: undefined,
        finalScore: undefined,
        totalScore: 0,
      }));
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (type === "number") {
      setFormData((prev) => ({
        ...prev,
        [name]: value === "" ? undefined : parseFloat(value),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    setSuccess("");

    if (!studentId) {
      setLocalError(t("students.scoreAdd.errors.studentIdMissing"));
      return;
    }

    if (!formData.bookId) {
      setLocalError(t("students.scoreAdd.errors.bookRequired"));
      return;
    }

    const isEnrolled = enrolledBooks.some(
      (eb) => eb.bookId === formData.bookId,
    );
    if (!isEnrolled) {
      setLocalError(t("students.scoreAdd.errors.bookNotEnrolled"));
      return;
    }

    const scoresArray = normalizeArray(rawScores);
    const alreadyHasScore = scoresArray.some(
      (s: any) => s.bookId === formData.bookId,
    );
    if (alreadyHasScore) {
      setLocalError(t("students.scoreAdd.errors.bookAlreadyScored"));
      return;
    }

    if (!formData.teacherId) {
      setLocalError(t("students.scoreAdd.errors.teacherRequired"));
      return;
    }

    const hasMidterm =
      formData.midtermScore !== undefined && formData.midtermScore !== null;
    const hasFinal =
      formData.finalScore !== undefined && formData.finalScore !== null;

    if (!hasMidterm && !hasFinal) {
      setLocalError(t("students.scoreAdd.errors.scoreRequired"));
      return;
    }

    const submitData: CreateStudentScoreData = {
      studentId: studentId,
      bookId: formData.bookId,
      teacherId: formData.teacherId,
      totalScore: formData.totalScore,
      date: formData.date,
      time: formData.time,
      notes: formData.notes,
    };

    if (hasMidterm) {
      submitData.midtermScore = formData.midtermScore;
    }

    if (hasFinal) {
      submitData.finalScore = formData.finalScore;
    }

    const ok = await createStudentScore(submitData);
    if (!ok) return; // error surfaces via `error`

    setSuccess(t("students.scoreAdd.success"));

    setTimeout(() => {
      if (onSuccess) onSuccess();
      onClose();
    }, 1500);
  };

  const handleClose = () => {
    if (!saving) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {t("students.scoreAdd.title")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("students.scoreAdd.subtitle", { name: studentName })}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-50"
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

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
            <div className="flex items-start gap-2">
              <svg
                className="mt-0.5 h-5 w-5 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-sm font-medium text-red-700">{error}</p>
            </div>
          </div>
        )}

        {loadingData ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          </div>
        ) : enrolledBooks.length === 0 ? (
          <div className="rounded-lg bg-yellow-50 p-6 text-center">
            <div className="mb-4 text-4xl">📚</div>
            <h4 className="text-lg font-semibold text-yellow-800">
              {t("students.scoreAdd.emptyStates.noEnrollments.title")}
            </h4>
            <p className="mt-2 text-sm text-yellow-700">
              {t("students.scoreAdd.emptyStates.noEnrollments.subtitle")}
            </p>
            <button
              onClick={handleClose}
              className="mt-4 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium text-white hover:bg-yellow-700"
            >
              {t("common.close")}
            </button>
          </div>
        ) : availableBooks.length === 0 ? (
          <div className="rounded-lg bg-orange-50 p-6 text-center">
            <div className="mb-4 text-4xl">✅</div>
            <h4 className="text-lg font-semibold text-orange-800">
              {t("students.scoreAdd.emptyStates.allScored.title")}
            </h4>
            <p className="mt-2 text-sm text-orange-700">
              {t("students.scoreAdd.emptyStates.allScored.subtitle")}
            </p>
            <button
              onClick={handleClose}
              className="mt-4 rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
            >
              {t("common.close")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Info Banner */}
            <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-sm text-blue-800">
                <span className="font-medium">
                  {t("students.scoreAdd.infoNoteLabel")}
                </span>{" "}
                {t("students.scoreAdd.infoNoteText")}
              </p>
            </div>

            {/* Book Selection */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("students.scoreAdd.fields.selectBook")}{" "}
                <span className="text-red-500">*</span>
              </label>

              <div className="space-y-2">
                {availableBooks.map((eb) => (
                  <button
                    key={eb.bookId}
                    type="button"
                    onClick={() => handleBookChange(eb.bookId)}
                    disabled={saving}
                    className={`w-full rounded-lg border-2 p-4 text-start transition ${
                      formData.bookId === eb.bookId
                        ? "border-blue-500 bg-blue-50 shadow-md"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 px-3 py-1.5 text-sm font-semibold text-blue-800">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                              />
                            </svg>
                            {t("students.scoreAdd.bookCard.book", {
                              name: eb.bookName,
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-purple-100 px-3 py-1.5 text-sm font-semibold text-purple-800">
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                              />
                            </svg>
                            {t("students.scoreAdd.bookCard.teacher", {
                              name: eb.teacherName,
                            })}
                          </span>
                        </div>

                        {eb.time && (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-green-100 px-3 py-1.5 text-sm font-medium text-green-800">
                              <svg
                                className="h-4 w-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                              {t("students.scoreAdd.bookCard.time", {
                                time: eb.time,
                              })}
                            </span>
                          </div>
                        )}
                      </div>

                      {formData.bookId === eb.bookId && (
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500">
                          <svg
                            className="h-4 w-4 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <p className="mt-2 text-xs text-gray-500">
                {t("students.scoreAdd.availableCount", {
                  count: availableBooks.length,
                })}
              </p>
            </div>

            {/* Scores Grid */}
            <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.scoreAdd.fields.midtermScore")}
                </label>
                <input
                  type="number"
                  name="midtermScore"
                  value={formData.midtermScore ?? ""}
                  onChange={handleInputChange}
                  step="0.01"
                  placeholder={t("students.scoreAdd.placeholders.midtermScore")}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("students.scoreAdd.hints.optional")}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.scoreAdd.fields.finalScore")}
                </label>
                <input
                  type="number"
                  name="finalScore"
                  value={formData.finalScore ?? ""}
                  onChange={handleInputChange}
                  step="0.01"
                  placeholder={t("students.scoreAdd.placeholders.finalScore")}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("students.scoreAdd.hints.optional")}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.scoreAdd.fields.totalScore")}
                </label>
                <input
                  type="number"
                  name="totalScore"
                  value={formData.totalScore ?? 0}
                  disabled
                  className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-700"
                />
                <p className="mt-1 text-xs text-gray-400">
                  {t("students.scoreAdd.hints.autoCalculated")}
                </p>
              </div>
            </div>

            {/* ✅ Date and Time */}
            <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.scoreAdd.fields.date")}
                </label>
                <ShamsiDatePicker
                  value={formData.date}
                  onChange={(miladiISO) =>
                    setFormData((prev) => ({ ...prev, date: miladiISO }))
                  }
                  placeholder={t("students.scoreAdd.placeholders.date")}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.scoreAdd.fields.time")}
                  {formData.time && (
                    <span className="ml-2 text-xs font-normal text-green-600">
                      {t("students.scoreAdd.hints.autoFilledFromEnrollment")}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  name="time"
                  value={formData.time}
                  onChange={handleInputChange}
                  placeholder={t("students.scoreAdd.placeholders.time")}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("students.scoreAdd.hints.canBeEdited")}
                </p>
              </div>
            </div>

            {/* Notes */}
            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t("students.scoreAdd.fields.notes")}
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                rows={3}
                placeholder={t("students.scoreAdd.placeholders.notes")}
                disabled={saving}
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {/* Buttons */}
            <div className="mt-6 flex gap-3 border-t border-gray-200 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? t("common.saving")
                  : t("students.scoreAdd.buttons.add")}
              </button>
              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ScoreAddModal;
