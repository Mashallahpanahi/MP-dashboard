// src/components/students/StudentDetailModal.tsx
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import type { Student } from "@/api/studentApi";
// ✅ Shamsi formatter
import { formatShamsi } from "@/utils/dateConverter";

interface StudentDetailModalProps {
  isOpen: boolean;
  student: Student | null;
  onClose: () => void;
}

const StudentDetailModal = ({
  isOpen,
  student,
  onClose,
}: StudentDetailModalProps) => {
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  if (!isOpen || !student) return null;

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

  // ✅ Cast for legacy/optional fields not present on the current Student type
  // (image, fatherName, fatherPhone) — renders "—" if missing, same as before
  const studentAny = student as Student & {
    image?: string | null;
    fatherName?: string | null;
    fatherPhone?: string | null;
  };

  const getImageUrl = (imagePath: string | null | undefined) => {
    if (!imagePath) return null;
    if (imagePath.startsWith("http")) return imagePath;
    return `${API_URL}${imagePath}`;
  };

  const imageUrl = getImageUrl(studentAny.image);

  // Display-only helpers: DB value stays English, label is translated
  const getGenderLabel = (gender: string) => {
    if (gender === "Male") return t("students.register.gender.male");
    if (gender === "Female") return t("students.register.gender.female");
    return gender;
  };

  const getStatusLabel = (status: string) => {
    if (status === "Active") return t("students.register.statusOptions.active");
    if (status === "Inactive")
      return t("students.register.statusOptions.inactive");
    if (status === "Graduated")
      return t("students.register.statusOptions.graduated");
    return status;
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

  // ✅ Safe Shamsi formatters
  const formatShamsiDate = (dateStr: string | undefined) => {
    if (!dateStr) return "—";
    try {
      return formatShamsi(dateStr, "YYYY/MM/DD");
    } catch {
      return dateStr;
    }
  };

  const formatShamsiDateTime = (dateStr: string | undefined) => {
    if (!dateStr) return "—";
    try {
      const s = formatShamsi(dateStr, "YYYY/MM/DD");
      const d = new Date(dateStr);
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      return `${s} ${hh}:${mm}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="sticky top-0 rounded-t-xl border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">
                {t("students.detailModal.title")}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {t("students.detailModal.subtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <svg
                className="h-6 w-6"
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
          {/* Student Header with Image */}
          <div className="mb-6 flex items-center gap-4 rounded-lg bg-blue-50 p-4">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`${student.firstName} ${student.lastName}`}
                className="h-20 w-20 rounded-full border-2 border-blue-300 object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const parent = e.currentTarget.parentElement;
                  if (parent) {
                    const fallback = document.createElement("div");
                    fallback.className =
                      "flex h-20 w-20 items-center justify-center rounded-full bg-blue-200 text-2xl font-bold text-blue-700";
                    fallback.textContent = `${student.firstName.charAt(0)}${
                      student.lastName?.charAt(0) || ""
                    }`;
                    parent.appendChild(fallback);
                  }
                }}
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-200 text-2xl font-bold text-blue-700">
                {student.firstName.charAt(0)}
                {student.lastName?.charAt(0) || ""}
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-blue-900">
                {student.firstName} {student.lastName || ""}
              </h2>
              <p className="text-sm text-blue-700">
                {t("students.detailModal.studentNumberLabel", {
                  number: student.studentNumber || t("common.na"),
                })}
              </p>
              {/* ✅ Shamsi registration date */}
              <p className="text-xs text-blue-600">
                {t("students.detailModal.registeredLabel", {
                  date: formatShamsiDate(student.registrationDate),
                })}
              </p>
            </div>
          </div>

          {/* Main Info Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-gray-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("students.detailModal.sections.personal")}
              </h4>
              <InfoRow
                label={t("students.detailModal.fields.firstName")}
                value={student.firstName}
              />
              <InfoRow
                label={t("students.detailModal.fields.lastName")}
                value={student.lastName}
              />
              <InfoRow
                label={t("students.detailModal.fields.gender")}
                value={student.gender ? getGenderLabel(student.gender) : null}
              />
              <InfoRow
                label={t("students.detailModal.fields.phone")}
                value={student.phone}
              />
              {/* ✅ Shamsi birth date */}
              <InfoRow
                label={t("students.detailModal.fields.birthDate")}
                value={
                  student.birthDate ? formatShamsiDate(student.birthDate) : null
                }
              />
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {t("students.detailModal.sections.familyStatus")}
              </h4>
              <InfoRow
                label={t("students.detailModal.fields.fatherName")}
                value={studentAny.fatherName}
              />
              <InfoRow
                label={t("students.detailModal.fields.fatherPhone")}
                value={studentAny.fatherPhone ?? student.parentPhone}
              />
              <InfoRow
                label={t("students.detailModal.fields.status")}
                value={student.status ? getStatusLabel(student.status) : null}
              />
              <InfoRow
                label={t("students.detailModal.fields.address")}
                value={student.address}
              />
              <InfoRow
                label={t("students.detailModal.fields.notes")}
                value={student.notes}
              />
            </div>
          </div>

          {/* Timestamps */}
          <div className="mt-4 rounded-lg bg-gray-50 p-4">
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("students.detailModal.sections.system")}
            </h4>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {/* ✅ Shamsi created/updated */}
              <InfoRow
                label={t("students.detailModal.fields.createdAt")}
                value={formatShamsiDateTime(student.createdAt)}
              />
              <InfoRow
                label={t("students.detailModal.fields.updatedAt")}
                value={formatShamsiDateTime(student.updatedAt)}
              />
              <InfoRow
                label={t("students.detailModal.fields.id")}
                value={student.id}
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
              {t("common.close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDetailModal;
