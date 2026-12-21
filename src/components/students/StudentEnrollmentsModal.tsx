// src/components/students/StudentEnrollmentModal.tsx
//
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import {
  useCreateEnrollmentWithPayment,
  type CreateEnrollmentWithPaymentData,
} from "@/api/studentEnrollmentApi";
import type { Student } from "@/api/studentApi";
import { useActiveTeachers } from "@/api/teacherApi";
import { useActiveBooks } from "@/api/bookApi";
import { useClasses } from "@/api/classApi";
// ✅ Shamsi date picker + formatter
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";
import { formatMiladiISO } from "@/utils/dateConverter";
// ✅ Reuse the standalone history modal
import EnrollmentHistoryModal from "./EnrollmentHistoryModal";

interface StudentEnrollmentModalProps {
  isOpen: boolean;
  student: Student | null;
  onClose: () => void;
  onSuccess?: () => void;
}

// ✅ Date one month later, as MILADI ISO for the backend
const getOneMonthLater = (date: Date): string => {
  const newDate = new Date(date);
  newDate.setMonth(newDate.getMonth() + 1);
  return formatMiladiISO(newDate);
};

// ============================================
// SECTION HEADER COMPONENT (design helper)
// ============================================

const SectionHeader = ({
  icon,
  title,
  subtitle,
  color = "blue",
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  color?: "blue" | "green" | "purple" | "gray";
}) => {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 ring-blue-100",
    green: "bg-green-50 text-green-600 ring-green-100",
    purple: "bg-purple-50 text-purple-600 ring-purple-100",
    gray: "bg-gray-100 text-gray-600 ring-gray-200",
  };
  return (
    <div className="mb-4 flex items-center gap-3">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ${colorMap[color]}`}
      >
        {icon}
      </div>
      <div>
        <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
    </div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

const StudentEnrollmentModal = ({
  isOpen,
  student,
  onClose,
  onSuccess,
}: StudentEnrollmentModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ history opens as a separate modal (rendered below the enrollment modal)
  const [showHistory, setShowHistory] = useState(false);

  // ✅ toggles visibility of Status, Result, and Payment Status fields
  const [showAdvanced, setShowAdvanced] = useState(false);

  // ✅ Dropdown data hooks (auto-fetch on mount)
  const { data: teachersData, loading: teachersLoading } = useActiveTeachers();
  const { data: booksData, loading: booksLoading } = useActiveBooks();
  const { data: classesData, loading: classesLoading } = useClasses();

  const teachers = teachersData || [];
  const books = booksData || [];
  const classes = classesData || [];
  const loadingData = teachersLoading || booksLoading || classesLoading;

  // ✅ Create hook — destructure `createData` so we can read the backend
  //    response body (contains { success, message, error, data })
  const {
    createEnrollmentWithPayment,
    loading: saving,
    error: createError,
    createData,
  } = useCreateEnrollmentWithPayment();

  // ✅ Local error + success (form validation, PDF-style state)
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  // Combined error shown to the user
  const error = localError || createError || "";

  // ✅ Guard so the response effect only handles each response once
  const lastProcessedResponseRef = useRef<any>(null);

  // Form state — `period_of_pay` is now part of CreateEnrollmentWithPaymentData
  const [formData, setFormData] = useState<
    Partial<CreateEnrollmentWithPaymentData>
  >({
    studentId: student?.id || "",
    bookId: "",
    classId: "",
    teacherId: "",
    startDate: "",
    endDate: "",
    time: "",
    status: "Studying",
    result: "In Progress",
    fee: 0,
    discount: 0,
    finalFee: 0,
    date: "",
    paymentStatus: "Paid",
    period_of_pay: undefined,
  });

  // Reset when modal opens
  useEffect(() => {
    if (isOpen && student) {
      const today = formatMiladiISO(new Date());
      const oneMonthLater = getOneMonthLater(new Date());
      setFormData({
        studentId: student.id,
        bookId: "",
        classId: "",
        teacherId: "",
        startDate: today,
        endDate: oneMonthLater,
        time: "",
        status: "Studying",
        result: "In Progress",
        fee: 0,
        discount: 0,
        finalFee: 0,
        date: today,
        paymentStatus: "Paid",
        period_of_pay: undefined,
      });
      setSuccess("");
      setLocalError("");
      setShowAdvanced(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, student]);

  // Auto-calculate final fee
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

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    // ✅ period_of_pay is optional — empty → undefined, else number
    if (name === "period_of_pay") {
      setFormData((prev) => ({
        ...prev,
        period_of_pay: value === "" ? undefined : parseFloat(value),
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "number" ||
        name === "fee" ||
        name === "discount" ||
        name === "finalFee"
          ? value === ""
            ? 0
            : parseFloat(value)
          : value,
    }));
  };

  // ✅ When a book is selected, auto-fill the fee from book.bookFee.
  //    The user can still edit the fee afterwards.
  const handleBookChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const bookId = e.target.value;
    const selectedBook = books.find((b) => b.id === bookId);
    const bookFee = selectedBook?.bookFee
      ? parseFloat(String(selectedBook.bookFee))
      : 0;

    setFormData((prev) => ({
      ...prev,
      bookId,
      fee: isNaN(bookFee) ? 0 : bookFee,
    }));
  };

  const resetForm = () => {
    const today = formatMiladiISO(new Date());
    const oneMonthLater = getOneMonthLater(new Date());
    setFormData({
      studentId: student?.id || "",
      bookId: "",
      classId: "",
      teacherId: "",
      startDate: today,
      endDate: oneMonthLater,
      time: "",
      status: "Studying",
      result: "In Progress",
      fee: 0,
      discount: 0,
      finalFee: 0,
      date: today,
      paymentStatus: "Paid",
      period_of_pay: undefined,
    });
    setLocalError("");
    setSuccess("");
    setShowAdvanced(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    setSuccess("");

    // Validation
    if (!formData.bookId) {
      setLocalError(t("students.enrollmentModal.errors.bookRequired"));
      return;
    }
    if (!formData.classId) {
      setLocalError(t("students.enrollmentModal.errors.classRequired"));
      return;
    }
    if (!formData.teacherId) {
      setLocalError(t("students.enrollmentModal.errors.teacherRequired"));
      return;
    }
    if (!formData.startDate) {
      setLocalError(t("students.enrollmentModal.errors.startDateRequired"));
      return;
    }
    if (!formData.endDate) {
      setLocalError(t("students.enrollmentModal.errors.endDateRequired"));
      return;
    }
    if (!formData.fee || formData.fee <= 0) {
      setLocalError(t("students.enrollmentModal.errors.feeRequired"));
      return;
    }
    if (!formData.date) {
      setLocalError(t("students.enrollmentModal.errors.paymentDateRequired"));
      return;
    }

    // ✅ include period_of_pay in the payload (undefined is dropped by JSON)
    const submitData: CreateEnrollmentWithPaymentData = {
      studentId: formData.studentId!,
      bookId: formData.bookId,
      classId: formData.classId,
      teacherId: formData.teacherId,
      startDate: formData.startDate,
      endDate: formData.endDate,
      time: formData.time || "",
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
      period_of_pay: formData.period_of_pay,
    };

    // ✅ Trigger mutation — the response effect below decides what to show
    await createEnrollmentWithPayment(submitData);
  };

  // ✅ React to the backend response body.
  //    - success: false (e.g., "already enrolled") → show `message` as error
  //    - success: true (or undefined)             → show `message` as success
  //    The backend returns HTTP 200/201 even on soft failures, so `createError`
  //    is not populated in that case — we must read `createData.success`.
  useEffect(() => {
    if (!createData) return;
    if (createData === lastProcessedResponseRef.current) return;
    lastProcessedResponseRef.current = createData;

    const response = createData as any;

    if (response?.success === false) {
      // Soft failure — backend returned HTTP 200 with success:false
      setLocalError(
        response?.message || t("students.enrollmentModal.errors.enrollFailed"),
      );
      return;
    }

    // Success — show the backend's own message
    setSuccess(
      response?.message || t("students.enrollmentModal.success.enrolled"),
    );
    setTimeout(() => {
      if (onSuccess) onSuccess();
      onClose();
      resetForm();
    }, 3000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createData]);

  // ✅ Open the standalone EnrollmentHistoryModal
  const handleOpenHistory = () => {
    setShowHistory(true);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div
          className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          dir={isRtl ? "rtl" : "ltr"}
        >
          {/* HEADER */}
          <div className="flex items-center justify-between border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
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
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {t("students.enrollmentModal.title")}
                </h3>
                <p className="mt-0.5 text-xs text-gray-600">
                  {t("students.enrollmentModal.subtitle", {
                    firstName: student?.firstName || "",
                    lastName: student?.lastName || "",
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenHistory}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
                title={t("students.enrollmentModal.historyButtonTitle")}
              >
                {t("students.enrollmentModal.historyButton")}
              </button>

              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white hover:text-gray-600 disabled:cursor-not-allowed disabled:opacity-50"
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
          </div>

          {/* BODY */}
          <div className="flex-1 overflow-y-auto bg-gray-50 px-6 py-5">
            {loadingData ? (
              <div className="flex items-center justify-center py-16">
                <div className="text-center">
                  <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
                  <p className="mt-4 text-sm text-gray-500">
                    {t("students.enrollmentModal.loadingData")}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* ===== COURSE INFORMATION ===== */}
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    color="blue"
                    title={t("students.enrollmentModal.sections.course.title")}
                    subtitle={t(
                      "students.enrollmentModal.sections.course.subtitle",
                    )}
                    icon={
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
                          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                        />
                      </svg>
                    }
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.book")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="bookId"
                        value={formData.bookId || ""}
                        onChange={handleBookChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">
                          {t(
                            "students.enrollmentModal.placeholders.selectBook",
                          )}
                        </option>
                        {books.map((book) => (
                          <option key={book.id} value={book.id}>
                            {book.code
                              ? `${book.name} (${book.code})`
                              : book.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.class")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="classId"
                        value={formData.classId || ""}
                        onChange={handleInputChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">
                          {t(
                            "students.enrollmentModal.placeholders.selectClass",
                          )}
                        </option>
                        {classes.map((classItem) => (
                          <option key={classItem.id} value={classItem.id}>
                            {classItem.className} - {classItem.block || ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.teacher")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="teacherId"
                        value={formData.teacherId || ""}
                        onChange={handleInputChange}
                        required
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">
                          {t(
                            "students.enrollmentModal.placeholders.selectTeacher",
                          )}
                        </option>
                        {teachers.map((teacher) => (
                          <option key={teacher.id} value={teacher.id}>
                            {teacher.firstName} {teacher.lastName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* ===== COURSE SCHEDULE ===== */}
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    color="purple"
                    title={t(
                      "students.enrollmentModal.sections.schedule.title",
                    )}
                    subtitle={t(
                      "students.enrollmentModal.sections.schedule.subtitle",
                    )}
                    icon={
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
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    }
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.startDate")}{" "}
                        <span className="text-red-500">*</span>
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
                          "students.enrollmentModal.placeholders.date",
                        )}
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.defaultToday")}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.endDate")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <ShamsiDatePicker
                        value={formData.endDate || ""}
                        onChange={(miladiISO) =>
                          setFormData((prev) => ({
                            ...prev,
                            endDate: miladiISO,
                          }))
                        }
                        placeholder={t(
                          "students.enrollmentModal.placeholders.date",
                        )}
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.defaultOneMonth")}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.time")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        type="text"
                        name="time"
                        value={formData.time || ""}
                        onChange={handleInputChange}
                        placeholder={t(
                          "students.enrollmentModal.placeholders.time",
                        )}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.timeHint")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ===== PAYMENT INFORMATION ===== */}
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <SectionHeader
                    color="green"
                    title={t("students.enrollmentModal.sections.payment.title")}
                    subtitle={t(
                      "students.enrollmentModal.sections.payment.subtitle",
                    )}
                    icon={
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
                          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    }
                  />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.fee")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        name="fee"
                        value={formData.fee || ""}
                        onChange={handleInputChange}
                        placeholder="1000"
                        required
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.feeAutoFilled")}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.discount")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        name="discount"
                        value={formData.discount || ""}
                        onChange={handleInputChange}
                        placeholder="0"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.finalFee")}
                      </label>
                      <input
                        type="number"
                        value={formData.finalFee || 0}
                        disabled
                        className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-700"
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.finalFeeAutoCalc")}
                      </p>
                    </div>

                    {/* Payment Date — Shamsi picker */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.paymentDate")}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <ShamsiDatePicker
                        value={formData.date || ""}
                        onChange={(miladiISO) =>
                          setFormData((prev) => ({
                            ...prev,
                            date: miladiISO,
                          }))
                        }
                        placeholder={t(
                          "students.enrollmentModal.placeholders.date",
                        )}
                      />
                      <p className="mt-1 text-[10px] text-gray-400">
                        {t("students.enrollmentModal.hints.defaultToday")}
                      </p>
                    </div>

                    {/* period of payment */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                        {t("students.enrollmentModal.fields.periodOfPay")}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        name="period_of_pay"
                        value={formData.period_of_pay ?? ""}
                        onChange={handleInputChange}
                        placeholder="1"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>

                {/* ===== SHOW MORE TOGGLE (at the end) ===== */}
                <div className="flex flex-col items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-5 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <svg
                      className={`h-4 w-4 transition-transform duration-200 ${
                        showAdvanced ? "rotate-180" : ""
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                    <span>
                      {showAdvanced
                        ? t("students.enrollmentModal.toggle.hideMore")
                        : t("students.enrollmentModal.toggle.showMore")}
                    </span>
                  </button>
                  {!showAdvanced && (
                    <p className="text-center text-[10px] text-gray-600">
                      {t("students.enrollmentModal.toggle.hint")}
                    </p>
                  )}
                </div>

                {/* ===== ADVANCED OPTIONS (revealed at the end) ===== */}
                {showAdvanced && (
                  <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-5 shadow-sm">
                    <SectionHeader
                      color="gray"
                      title={t(
                        "students.enrollmentModal.sections.advanced.title",
                      )}
                      subtitle={t(
                        "students.enrollmentModal.sections.advanced.subtitle",
                      )}
                      icon={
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
                            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                      }
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                      {/* Status */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                          {t("students.enrollmentModal.fields.status")}
                        </label>
                        <select
                          name="status"
                          value={formData.status || "Studying"}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="Studying">
                            {t(
                              "students.enrollmentModal.statusOptions.studying",
                            )}
                          </option>
                          <option value="Pending">
                            {t(
                              "students.enrollmentModal.statusOptions.pending",
                            )}
                          </option>
                          <option value="Completed">
                            {t(
                              "students.enrollmentModal.statusOptions.completed",
                            )}
                          </option>
                          <option value="Dropped">
                            {t(
                              "students.enrollmentModal.statusOptions.dropped",
                            )}
                          </option>
                        </select>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {t("students.enrollmentModal.hints.defaultStudying")}
                        </p>
                      </div>

                      {/* Result */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                          {t("students.enrollmentModal.fields.result")}
                        </label>
                        <select
                          name="result"
                          value={formData.result || "In Progress"}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="In Progress">
                            {t(
                              "students.enrollmentModal.resultOptions.inProgress",
                            )}
                          </option>
                          <option value="Passed">
                            {t("students.enrollmentModal.resultOptions.passed")}
                          </option>
                          <option value="Failed">
                            {t("students.enrollmentModal.resultOptions.failed")}
                          </option>
                          <option value="Pending">
                            {t(
                              "students.enrollmentModal.resultOptions.pending",
                            )}
                          </option>
                        </select>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {t(
                            "students.enrollmentModal.hints.defaultInProgress",
                          )}
                        </p>
                      </div>

                      {/* Payment Status */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                          {t("students.enrollmentModal.fields.paymentStatus")}
                        </label>
                        <select
                          name="paymentStatus"
                          value={formData.paymentStatus || "Paid"}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="Paid">
                            {t(
                              "students.enrollmentModal.paymentStatusOptions.paid",
                            )}
                          </option>
                          <option value="Pending">
                            {t(
                              "students.enrollmentModal.paymentStatusOptions.pending",
                            )}
                          </option>
                          <option value="Partial">
                            {t(
                              "students.enrollmentModal.paymentStatusOptions.partial",
                            )}
                          </option>
                          <option value="Unpaid">
                            {t(
                              "students.enrollmentModal.paymentStatusOptions.unpaid",
                            )}
                          </option>
                          <option value="Overdue">
                            {t(
                              "students.enrollmentModal.paymentStatusOptions.overdue",
                            )}
                          </option>
                        </select>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {t("students.enrollmentModal.hints.defaultPaid")}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages */}
                <div>
                  {success && (
                    <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                      <div className="flex items-start gap-2">
                        <svg
                          className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <p className="text-sm font-medium text-green-800">
                          {success}
                        </p>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                      <div className="flex items-start gap-2">
                        <svg
                          className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600"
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
                        <p className="text-sm font-medium text-red-700">
                          {error}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={saving}
                    className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <svg
                          className="mr-2 inline h-4 w-4 animate-spin"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        {t("students.enrollmentModal.buttons.enrolling")}
                      </>
                    ) : (
                      t("students.enrollmentModal.buttons.enroll")
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* ✅ HISTORY MODAL — rendered after the form modal so it stacks on top */}
      <EnrollmentHistoryModal
        isOpen={showHistory}
        student={student}
        onClose={() => setShowHistory(false)}
      />
    </>
  );
};

export default StudentEnrollmentModal;
