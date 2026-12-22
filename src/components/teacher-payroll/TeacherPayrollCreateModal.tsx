// src/components/teacher-payroll/TeacherPayrollCreateModal.tsx
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import { useTeachers } from "@/api/teacherPayrollApi";
import type {
  CreateTeacherPayrollData,
  Teacher,
} from "@/api/teacherPayrollApi";
// ✅ Shamsi helpers + picker — single source of truth for all date conversion
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";
import {
  convertToShamsi,
  convertToMillady,
  formatMiladiISO,
  SHAMSI_MONTHS,
} from "@/utils/dateConverter";

interface TeacherPayrollCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (data: CreateTeacherPayrollData) => Promise<void>;
  isLoading?: boolean;
  prefillData?: CreateTeacherPayrollData | null;
}

// ✅ Shamsi month options
const SHAMSI_MONTH_OPTIONS = SHAMSI_MONTHS.map((label, i) => ({
  value: i + 1,
  label,
}));

// ✅ Get default Shamsi month/year (previous Shamsi month) — utils only
const getDefaultShamsiMonthYear = () => {
  try {
    const todayShamsi = convertToShamsi(new Date());
    let month = todayShamsi.month - 1;
    let year = todayShamsi.year;
    if (month === 0) {
      month = 12;
      year = year - 1;
    }
    return { month, year };
  } catch {
    return { month: 1, year: 1404 };
  }
};

const TeacherPayrollCreateModal = ({
  isOpen,
  onClose,
  onCreate,
  isLoading = false,
  prefillData = null,
}: TeacherPayrollCreateModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  const defaultShamsi = getDefaultShamsiMonthYear();

  // ✅ Shamsi month/year shown to the user
  const [shamsiMonth, setShamsiMonth] = useState<number>(defaultShamsi.month);
  const [shamsiYear, setShamsiYear] = useState<number>(defaultShamsi.year);

  const [formData, setFormData] = useState<CreateTeacherPayrollData>({
    teacherId: "",
    // Miladi values for backend — will be kept in sync via useEffect below
    month: 1,
    year: 2000,
    baseSalary: 0,
    paidAmount: 0,
    remainingSalary: 0,
    date: formatMiladiISO(new Date()),
    status: "Not Completed",
    notes: "",
  });

  // ✅ Teachers now come from the hook (replaces getTeachers())
  const { data: teachersData, loading: loadingTeachers } = useTeachers();
  const teachers: Teacher[] = Array.isArray(teachersData)
    ? teachersData.filter((t) => t.isActive)
    : [];

  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreFilled, setIsPreFilled] = useState(false);

  const prefillProcessedRef = useRef<string | null>(null);

  const safeNumber = (value: number | string | null | undefined): number => {
    if (value === null || value === undefined || value === "") return 0;
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? 0 : num;
  };

  // ✅ Keep Miladi month/year in formData synced with the Shamsi month/year.
  // Uses convertToMillady from the shared utils — no inline math.
  useEffect(() => {
    try {
      const miladi = convertToMillady({
        year: shamsiYear,
        month: shamsiMonth,
        day: 1,
      });
      setFormData((prev) => ({
        ...prev,
        month: miladi.month,
        year: miladi.year,
      }));
    } catch {
      /* ignore */
    }
  }, [shamsiMonth, shamsiYear]);

  // ✅ Single useEffect: apply prefill once teachers have loaded
  useEffect(() => {
    if (!isOpen) {
      prefillProcessedRef.current = null;
      return;
    }

    // Wait until teachers have loaded before applying prefill
    if (loadingTeachers) return;

    setError("");

    const prefillKey = prefillData
      ? `${prefillData.teacherId}-${prefillData.month}-${prefillData.year}`
      : "no-prefill";

    if (prefillProcessedRef.current === prefillKey) {
      return;
    }
    prefillProcessedRef.current = prefillKey;

    if (prefillData) {
      const baseSalary = safeNumber(prefillData.baseSalary);
      const paidAmount =
        prefillData.paidAmount !== undefined
          ? safeNumber(prefillData.paidAmount)
          : baseSalary;
      const remaining = baseSalary - paidAmount;

      // ✅ Autofill Shamsi month/year from the incoming Miladi month/year
      //    using ONLY the shared utils and the SAME anchor as the payroll
      //    section (formatUnpaidMonth / getUnpaidShamsiParts):
      //      - Prefer already-converted Shamsi parts if the caller passed them
      //      - Otherwise use the LAST day of the Gregorian month as the anchor
      //        (March 31, 2026 → Hamal 11, 1405 ✅ instead of Hoot)
      let sMonth = defaultShamsi.month;
      let sYear = defaultShamsi.year;
      try {
        const preShamsiMonth = (prefillData as any).shamsiMonth;
        const preShamsiYear = (prefillData as any).shamsiYear;

        if (
          typeof preShamsiMonth === "number" &&
          typeof preShamsiYear === "number"
        ) {
          sMonth = preShamsiMonth;
          sYear = preShamsiYear;
        } else {
          const lastDay = new Date(
            prefillData.year,
            prefillData.month,
            0,
          ).getDate();
          const miladiEnd = formatMiladiISO({
            year: prefillData.year,
            month: prefillData.month,
            day: lastDay,
          });
          const sh = convertToShamsi(miladiEnd);
          sMonth = sh.month;
          sYear = sh.year;
        }
      } catch {
        /* keep defaults */
      }
      setShamsiMonth(sMonth);
      setShamsiYear(sYear);

      setFormData({
        teacherId: prefillData.teacherId,
        month: prefillData.month ?? defaultShamsi.month,
        year: prefillData.year ?? defaultShamsi.year,
        baseSalary,
        paidAmount,
        remainingSalary: remaining > 0 ? remaining : 0,
        date: prefillData.date || formatMiladiISO(new Date()),
        status: remaining <= 0 ? "Completed" : "Not Completed",
        notes: prefillData.notes || "",
      });

      const teacher = teachers.find((t) => t.id === prefillData.teacherId);
      if (teacher) setSelectedTeacher(teacher);
      setIsPreFilled(true);
    } else {
      const defaults = getDefaultShamsiMonthYear();
      setShamsiMonth(defaults.month);
      setShamsiYear(defaults.year);
      setFormData({
        teacherId: "",
        month: 1,
        year: 2000,
        baseSalary: 0,
        paidAmount: 0,
        remainingSalary: 0,
        date: formatMiladiISO(new Date()),
        status: "Not Completed",
        notes: "",
      });
      setSelectedTeacher(null);
      setIsPreFilled(false);
    }
  }, [isOpen, prefillData, loadingTeachers]);

  const handleTeacherChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const teacherId = e.target.value;
    const teacher = teachers.find((t) => t.id === teacherId);

    if (teacher) {
      const teacherSalary = safeNumber(teacher.salaryAmount);

      setSelectedTeacher(teacher);
      setFormData((prev) => ({
        ...prev,
        teacherId: teacherId,
        baseSalary: teacherSalary,
        paidAmount: 0,
        remainingSalary: teacherSalary,
        status: teacherSalary > 0 ? "Not Completed" : "Completed",
      }));
      setIsPreFilled(false);
    } else {
      setSelectedTeacher(null);
      setFormData((prev) => ({
        ...prev,
        teacherId: "",
        baseSalary: 0,
        paidAmount: 0,
        remainingSalary: 0,
      }));
    }
  };

  // Auto-calc remaining salary
  useEffect(() => {
    const remaining =
      safeNumber(formData.baseSalary) - safeNumber(formData.paidAmount);
    setFormData((prev) => {
      if (prev.remainingSalary === (remaining > 0 ? remaining : 0)) {
        return prev;
      }
      return {
        ...prev,
        remainingSalary: remaining > 0 ? remaining : 0,
        status: remaining <= 0 ? "Completed" : "Not Completed",
      };
    });
  }, [formData.baseSalary, formData.paidAmount]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "number" || name === "paidAmount"
          ? value === ""
            ? 0
            : parseInt(value, 10)
          : value,
    }));
  };

  const handlePaidAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      paidAmount: value === "" ? 0 : parseFloat(value),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.teacherId) {
      setError(t("teacherPayroll.createModal.errors.teacherRequired"));
      return;
    }

    if (!formData.baseSalary || formData.baseSalary <= 0) {
      setError(t("teacherPayroll.createModal.errors.baseSalaryMissing"));
      return;
    }

    if (!formData.month || formData.month < 1 || formData.month > 12) {
      setError(t("teacherPayroll.createModal.errors.invalidMonth"));
      return;
    }

    if (!formData.year || formData.year < 2000) {
      setError(t("teacherPayroll.createModal.errors.invalidYear"));
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      // ✅ formData.month / formData.year are Miladi (kept in sync via useEffect)
      await onCreate(formData);
      onClose();
    } catch (error) {
      console.error("Failed to pay salary:", error);
      setError(
        error instanceof Error
          ? error.message
          : t("teacherPayroll.createModal.errors.processFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const formatCurrency = (
    amount: number | string | null | undefined,
  ): string => {
    const num = safeNumber(amount);
    return `af ${num.toFixed(2)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-900">
              {t("teacherPayroll.createModal.title")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("teacherPayroll.createModal.subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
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

        {isPreFilled && (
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
              <div>
                <p className="text-sm font-medium text-green-700">
                  {t("teacherPayroll.createModal.prefillBanner.title")}
                </p>
                <p className="mt-0.5 text-xs text-green-600">
                  {t("teacherPayroll.createModal.prefillBanner.hint")}
                </p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Teacher */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.teacher")} *
              </label>
              <select
                name="teacherId"
                value={formData.teacherId}
                onChange={handleTeacherChange}
                required
                disabled={loadingTeachers || isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">
                  {t("teacherPayroll.createModal.placeholders.selectTeacher")}
                </option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.firstName} {teacher.lastName}
                  </option>
                ))}
              </select>
            </div>

            {/* ✅ Shamsi Month and Year */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t("teacherPayroll.createModal.fields.month")}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <select
                  value={shamsiMonth}
                  onChange={(e) => setShamsiMonth(parseInt(e.target.value))}
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {SHAMSI_MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t("teacherPayroll.createModal.fields.year")}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={shamsiYear}
                  onChange={(e) => setShamsiYear(parseInt(e.target.value) || 0)}
                  min="1300"
                  max="1500"
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            {/* Teacher Info Box */}
            {selectedTeacher && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <p className="mb-2 text-xs font-medium text-blue-600">
                  {t("teacherPayroll.createModal.selectedTeacher.heading")}
                </p>
                <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-600">
                      {t("teacherPayroll.createModal.selectedTeacher.name")}
                    </p>
                    <p className="font-semibold text-gray-900">
                      {selectedTeacher.firstName} {selectedTeacher.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">
                      {t(
                        "teacherPayroll.createModal.selectedTeacher.monthlySalary",
                      )}
                    </p>
                    <p className="font-bold text-blue-700">
                      {formatCurrency(selectedTeacher.salaryAmount)}
                    </p>
                  </div>
                  {/* ✅ Teacher's per-student share percentage */}
                  <div>
                    <p className="text-xs text-gray-600">
                      {t(
                        "teacherPayroll.createModal.selectedTeacher.percentage",
                      )}
                    </p>
                    <p className="font-bold text-purple-700">
                      {safeNumber(
                        (selectedTeacher as any).feePercentage,
                      ).toFixed(0)}
                      %
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Base Salary */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.baseSalary")}
              </label>
              <input
                type="number"
                name="baseSalary"
                value={formData.baseSalary || 0}
                disabled
                className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-700"
              />
              <p className="mt-1 text-xs text-gray-500">
                {t("teacherPayroll.createModal.hints.baseSalaryAutoFilled")}
              </p>
            </div>

            {/* Paid Amount */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.paidAmount")}
              </label>
              <input
                type="number"
                name="paidAmount"
                value={formData.paidAmount ?? ""}
                onChange={handlePaidAmountChange}
                step="0.01"
                min="0"
                max={formData.baseSalary}
                placeholder="0.00"
                disabled={isSubmitting || !selectedTeacher}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="mt-1 text-xs text-gray-500">
                {isPreFilled
                  ? t("teacherPayroll.createModal.hints.paidAmountPrefilled")
                  : t("teacherPayroll.createModal.hints.paidAmountPrompt")}
              </p>
            </div>

            {/* Remaining Salary */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.remainingSalary")}
              </label>
              <input
                type="number"
                name="remainingSalary"
                value={formData.remainingSalary || 0}
                disabled
                className={`w-full cursor-not-allowed rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold ${
                  safeNumber(formData.remainingSalary) > 0
                    ? "bg-orange-50 text-orange-700"
                    : "bg-green-50 text-green-700"
                }`}
              />
              {safeNumber(formData.remainingSalary) === 0 && (
                <p className="mt-1 text-xs font-medium text-green-600">
                  {t("teacherPayroll.createModal.hints.willComplete")}
                </p>
              )}
            </div>

            {/* ✅ Payment Date — Shamsi picker */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.paymentDate")}
              </label>
              <ShamsiDatePicker
                value={formData.date}
                onChange={(miladiISO) =>
                  setFormData((prev) => ({ ...prev, date: miladiISO }))
                }
                placeholder={t("teacherPayroll.createModal.placeholders.date")}
              />
            </div>

            {/* Status */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.status")}
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="Completed">
                  {t("teacherPayroll.createModal.statusOptions.completed")}
                </option>
                <option value="Not Completed">
                  {t("teacherPayroll.createModal.statusOptions.notCompleted")}
                </option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t("teacherPayroll.createModal.fields.notes")}
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={2}
                placeholder={t("teacherPayroll.createModal.placeholders.notes")}
                disabled={isSubmitting}
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          <div className="mt-6 flex gap-3 border-t border-gray-200 pt-4">
            <button
              type="submit"
              disabled={isSubmitting || loadingTeachers || !selectedTeacher}
              className="flex-1 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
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
                  {t("teacherPayroll.createModal.buttons.processing")}
                </>
              ) : (
                <>
                  <svg
                    className="mr-2 inline h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                  {t("teacherPayroll.createModal.buttons.paySalary")}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeacherPayrollCreateModal;