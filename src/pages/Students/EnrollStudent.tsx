// src/pages/Students/EnrollStudent.tsx
import { FormEvent, useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import { useNavigate, useParams } from "react-router-dom";
import {
  useCreateEnrollmentWithPayment,
  type CreateEnrollmentWithPaymentData,
} from "@/api/studentEnrollmentApi";
import { useStudentById } from "@/api/studentApi";
import { useActiveTeachers, type Teacher } from "@/api/teacherApi";
import { useActiveBooks, type Book } from "@/api/bookApi";
import { useClasses, type Class } from "@/api/classApi";
// ✅ Shamsi date picker
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";
import { formatMiladiISO } from "@/utils/dateConverter";

const EnrollStudent = () => {
  const navigate = useNavigate();
  const { studentId } = useParams<{ studentId: string }>();
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Hooks replace every imperative fetch
  const { data: studentData, loading: studentLoading } = useStudentById(
    studentId ?? "",
    !!studentId,
  );

  const { data: teachersData, loading: teachersLoading } = useActiveTeachers();
  const { data: booksData, loading: booksLoading } = useActiveBooks();
  const { data: classesData, loading: classesLoading } = useClasses();

  const {
    createEnrollmentWithPayment,
    loading: creatingEnrollment,
    error: createError,
  } = useCreateEnrollmentWithPayment();

  // Local state
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  // Combined error shown to the user
  const error = localError || createError || "";

  // Data for dropdowns
  const teachers: Teacher[] = teachersData || [];
  const books: Book[] = booksData || [];
  const classes: Class[] = classesData || [];

  const loadingData = teachersLoading || booksLoading || classesLoading;

  // Student name (derived)
  const studentName =
    studentData && studentData.id === studentId
      ? `${studentData.firstName} ${studentData.lastName || ""}`
      : "";

  // ✅ Form state — initial `date` set to today (Miladi ISO for backend)
  const [formData, setFormData] = useState<
    Partial<CreateEnrollmentWithPaymentData>
  >(() => ({
    studentId: studentId || "",
    bookId: "",
    classId: "",
    teacherId: "",
    startDate: "",
    endDate: "",
    status: "Studying",
    result: "In Progress",
    fee: 0,
    discount: 0,
    finalFee: 0,
    date: formatMiladiISO(new Date()),
    paymentStatus: "Pending",
    score: undefined,
    scoreDate: "",
    scoreTime: "",
    scoreNotes: "",
  }));

  // ✅ Keep formData.studentId in sync if URL param changes
  useEffect(() => {
    if (studentId) {
      setFormData((prev) =>
        prev.studentId === studentId ? prev : { ...prev, studentId },
      );
    }
  }, [studentId]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "number" ||
        name === "fee" ||
        name === "discount" ||
        name === "finalFee" ||
        name === "score"
          ? value === ""
            ? 0
            : parseFloat(value)
          : value,
    }));
  };

  // Auto-calculate final fee when fee or discount changes
  useEffect(() => {
    const fee = formData.fee || 0;
    const discount = formData.discount || 0;
    const finalFee = fee - discount;
    setFormData((prev) => ({
      ...prev,
      finalFee: finalFee > 0 ? finalFee : 0,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.fee, formData.discount]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError("");
    setSuccess("");

    // Validate required fields
    if (!formData.bookId) {
      setLocalError(t("students.enrollStudent.errors.bookRequired"));
      return;
    }
    if (!formData.classId) {
      setLocalError(t("students.enrollStudent.errors.classRequired"));
      return;
    }
    if (!formData.teacherId) {
      setLocalError(t("students.enrollStudent.errors.teacherRequired"));
      return;
    }
    if (!formData.startDate) {
      setLocalError(t("students.enrollStudent.errors.startDateRequired"));
      return;
    }
    if (!formData.endDate) {
      setLocalError(t("students.enrollStudent.errors.endDateRequired"));
      return;
    }
    if (!formData.fee || formData.fee <= 0) {
      setLocalError(t("students.enrollStudent.errors.feeRequired"));
      return;
    }
    if (!formData.date) {
      setLocalError(t("students.enrollStudent.errors.paymentDateRequired"));
      return;
    }

    // Prepare data for submission
    const submitData: CreateEnrollmentWithPaymentData = {
      studentId: formData.studentId!,
      bookId: formData.bookId,
      classId: formData.classId,
      teacherId: formData.teacherId,
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status as
        | "Studying"
        | "Completed"
        | "Dropped"
        | "Pending",
      result: formData.result as
        | "Passed"
        | "Failed"
        | "Pending"
        | "In Progress",
      fee: formData.fee,
      discount: formData.discount || 0,
      finalFee: formData.finalFee || formData.fee,
      date: formData.date,
      paymentStatus: formData.paymentStatus as
        | "Paid"
        | "Pending"
        | "Partially Paid"
        | "Overdue",
      score: formData.score || undefined,
      scoreDate: formData.scoreDate || undefined,
      scoreTime: formData.scoreTime || undefined,
      scoreNotes: formData.scoreNotes || undefined,
    };

    const ok = await createEnrollmentWithPayment(submitData);
    if (!ok) return; // error surfaces via `error`

    setSuccess(t("students.enrollStudent.success"));
    setTimeout(() => {
      navigate("/students/all");
    }, 1500);
  };

  if (loadingData || (studentLoading && studentId)) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-gray-500">
            {t("students.enrollStudent.loadingData")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {t("students.enrollStudent.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("students.enrollStudent.subtitle", {
              name: studentName || t("students.enrollStudent.studentFallback"),
            })}
          </p>
        </div>

        {/* Success */}
        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="text-sm font-medium text-green-700">{success}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-700">{error}</p>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          {/* Course Selection */}
          <div className="mb-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("students.enrollStudent.sections.courseSelection")}
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Book */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.book")} *
                </label>
                <select
                  name="bookId"
                  value={formData.bookId || ""}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    {t("students.enrollStudent.placeholders.selectBook")}
                  </option>
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.name} ({book.code}) -{" "}
                      {t("students.enrollStudent.bookOption.levelLabel", {
                        level: book.level,
                      })}
                    </option>
                  ))}
                </select>
              </div>

              {/* Class */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.class")} *
                </label>
                <select
                  name="classId"
                  value={formData.classId || ""}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    {t("students.enrollStudent.placeholders.selectClass")}
                  </option>
                  {classes.map((classItem) => (
                    <option key={classItem.id} value={classItem.id}>
                      {classItem.className} - {classItem.block}
                    </option>
                  ))}
                </select>
              </div>

              {/* Teacher */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.teacher")} *
                </label>
                <select
                  name="teacherId"
                  value={formData.teacherId || ""}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    {t("students.enrollStudent.placeholders.selectTeacher")}
                  </option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.firstName} {teacher.lastName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.status")}
                </label>
                <select
                  name="status"
                  value={formData.status || "Studying"}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="Studying">
                    {t("students.enrollStudent.statusOptions.studying")}
                  </option>
                  <option value="Pending">
                    {t("students.enrollStudent.statusOptions.pending")}
                  </option>
                  <option value="Completed">
                    {t("students.enrollStudent.statusOptions.completed")}
                  </option>
                  <option value="Dropped">
                    {t("students.enrollStudent.statusOptions.dropped")}
                  </option>
                </select>
              </div>

              {/* Result */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.result")}
                </label>
                <select
                  name="result"
                  value={formData.result || "In Progress"}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="In Progress">
                    {t("students.enrollStudent.resultOptions.inProgress")}
                  </option>
                  <option value="Passed">
                    {t("students.enrollStudent.resultOptions.passed")}
                  </option>
                  <option value="Failed">
                    {t("students.enrollStudent.resultOptions.failed")}
                  </option>
                  <option value="Pending">
                    {t("students.enrollStudent.resultOptions.pending")}
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Course Dates — Shamsi pickers */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("students.enrollStudent.sections.courseDates")}
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.startDate")} *
                </label>
                <ShamsiDatePicker
                  value={formData.startDate || ""}
                  onChange={(miladiISO) =>
                    setFormData((prev) => ({
                      ...prev,
                      startDate: miladiISO,
                    }))
                  }
                  placeholder={t(
                    "students.enrollStudent.placeholders.startDate",
                  )}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.endDate")} *
                </label>
                <ShamsiDatePicker
                  value={formData.endDate || ""}
                  onChange={(miladiISO) =>
                    setFormData((prev) => ({
                      ...prev,
                      endDate: miladiISO,
                    }))
                  }
                  placeholder={t("students.enrollStudent.placeholders.endDate")}
                />
              </div>
            </div>
          </div>

          {/* Payment Information */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("students.enrollStudent.sections.paymentInformation")}
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.fee")} *
                </label>
                <input
                  name="fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.fee || ""}
                  onChange={handleChange}
                  placeholder="1000"
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.discount")}
                </label>
                <input
                  name="discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.discount || ""}
                  onChange={handleChange}
                  placeholder="100"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.finalFee")}
                </label>
                <input
                  type="number"
                  value={formData.finalFee || 0}
                  disabled
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("students.enrollStudent.hints.finalFeeAutoCalc")}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.paymentDate")} *
                </label>
                <ShamsiDatePicker
                  value={formData.date || ""}
                  onChange={(miladiISO) =>
                    setFormData((prev) => ({ ...prev, date: miladiISO }))
                  }
                  placeholder={t(
                    "students.enrollStudent.placeholders.paymentDate",
                  )}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.paymentStatus")}
                </label>
                <select
                  name="paymentStatus"
                  value={formData.paymentStatus || "Pending"}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="Paid">
                    {t("students.enrollStudent.paymentStatusOptions.paid")}
                  </option>
                  <option value="Pending">
                    {t("students.enrollStudent.paymentStatusOptions.pending")}
                  </option>
                  <option value="Partially Paid">
                    {t(
                      "students.enrollStudent.paymentStatusOptions.partiallyPaid",
                    )}
                  </option>
                  <option value="Overdue">
                    {t("students.enrollStudent.paymentStatusOptions.overdue")}
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Score Information (Optional) */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("students.enrollStudent.sections.scoreInformation")}{" "}
              <span className="text-sm font-normal text-gray-500">
                {t("students.enrollStudent.fields.optional")}
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.score")}
                </label>
                <input
                  name="score"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.score || ""}
                  onChange={handleChange}
                  placeholder="85.5"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.scoreDate")}
                </label>
                <ShamsiDatePicker
                  value={formData.scoreDate || ""}
                  onChange={(miladiISO) =>
                    setFormData((prev) => ({ ...prev, scoreDate: miladiISO }))
                  }
                  placeholder={t(
                    "students.enrollStudent.placeholders.scoreDate",
                  )}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.scoreTime")}
                </label>
                <input
                  name="scoreTime"
                  type="time"
                  value={formData.scoreTime || ""}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("students.enrollStudent.fields.scoreNotes")}
                </label>
                <textarea
                  name="scoreNotes"
                  value={formData.scoreNotes || ""}
                  onChange={handleChange}
                  rows={2}
                  placeholder={t(
                    "students.enrollStudent.placeholders.scoreNotes",
                  )}
                  className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/students/all")}
              disabled={creatingEnrollment}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={creatingEnrollment}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creatingEnrollment
                ? t("students.enrollStudent.buttons.enrolling")
                : t("students.enrollStudent.buttons.enroll")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EnrollStudent;
