// src/pages/Teachers/TeacherRegister.tsx
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import { useCreateTeacher, type CreateTeacherData } from "@/api/teacherApi";
import { useNavigate } from "react-router-dom";
// ✅ Shamsi date picker
import ShamsiDatePicker from "@/utils/ShamsiDatePicker";

const TeacherRegister = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Hook replaces createTeacher + local loading/error state
  const { createTeacher, loading, error: apiError } = useCreateTeacher();

  // ⚠️ hireDate is stored as MILADI ISO ("YYYY-MM-DD") for the backend
  const [formData, setFormData] = useState<CreateTeacherData>({
    firstName: "",
    lastName: "",
    gender: "",
    phone: "",
    email: "",
    address: "",
    salaryType: "",
    salaryAmount: 0,
    feePercentage: 0,
    hireDate: "",
    isActive: true,
  });

  const [success, setSuccess] = useState("");

  // Hook's error is `null` when no error, otherwise the backend string.
  // Coerce to "" so `.includes(...)` below works without null checks.
  const error = apiError || "";

  // ============================================
  // CHANGE HANDLER (text/number/select)
  // ============================================
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        name === "salaryAmount" || name === "feePercentage"
          ? value === ""
            ? 0
            : Number(value)
          : value,
    }));
  };

  // ============================================
  // SPECIAL HANDLER FOR HIRE DATE (Shamsi picker → Miladi ISO)
  // ============================================
  const handleHireDateChange = (miladiISO: string) => {
    setFormData((prev) => ({ ...prev, hireDate: miladiISO }));
  };

  // ============================================
  // SUBMIT
  // ============================================
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSuccess("");

    // Prepare payload
    const submitData = { ...formData };

    if (submitData.salaryType === "Fixed") {
      submitData.feePercentage = 0;
    } else if (submitData.salaryType === "PerStudent") {
      submitData.salaryAmount = 0;
    }

    const payload: Partial<CreateTeacherData> = { ...submitData };
    if (!payload.email) delete payload.email;
    if (!payload.address) delete payload.address;

    // ✅ Single call — the hook returns true on success, false on failure.
    //    On failure, `apiError` will be populated for the error banner.
    const ok = await createTeacher(payload as CreateTeacherData);

    if (ok) {
      setSuccess(t("teachers.register.success"));

      setTimeout(() => {
        navigate("/teachers/all");
      }, 1500);
    }
  };

  const currentSalaryType = formData.salaryType;

  return (
    <div className="p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {t("teachers.register.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("teachers.register.subtitle")}
          </p>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="text-sm font-medium text-green-700">{success}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600"
                xmlns="http://www.w3.org/2000/svg"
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
              <div>
                <p className="text-sm font-medium text-red-700">{error}</p>
                {(error.includes("phone number") ||
                  error.includes("email address")) && (
                  <p className="mt-1 text-sm text-red-600">
                    {t("teachers.register.errorPhoneHint")}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          {/* Personal Information */}
          <div className="mb-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("teachers.register.sections.personal")}
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* First Name */}
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.firstName")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder={t("teachers.register.placeholders.firstName")}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Last Name */}
              <div>
                <label
                  htmlFor="lastName"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.lastName")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder={t("teachers.register.placeholders.lastName")}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Gender */}
              <div>
                <label
                  htmlFor="gender"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.gender")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    {t("teachers.register.gender.select")}
                  </option>
                  <option value="Male">
                    {t("teachers.register.gender.male")}
                  </option>
                  <option value="Female">
                    {t("teachers.register.gender.female")}
                  </option>
                </select>
              </div>

              {/* Phone */}
              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.phone")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder={t("teachers.register.placeholders.phone")}
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("teachers.register.hints.phoneUnique")}
                </p>
              </div>

              {/* Email - Optional */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.email")}
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t("teachers.register.placeholders.email")}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("teachers.register.hints.optional")}
                </p>
              </div>

              {/* ✅ Hire Date — Shamsi picker (Miladi sent to backend) */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {t("teachers.register.fields.hireDate")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <ShamsiDatePicker
                  value={formData.hireDate}
                  onChange={handleHireDateChange}
                  placeholder={t("teachers.register.placeholders.hireDate")}
                />
              </div>

              {/* Address - Optional */}
              <div className="md:col-span-2">
                <label
                  htmlFor="address"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.address")}
                </label>

                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder={t("teachers.register.placeholders.address")}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">
                  {t("teachers.register.hints.optional")}
                </p>
              </div>
            </div>
          </div>

          {/* Salary Information */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("teachers.register.sections.salary")}
            </h2>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Salary Type */}
              <div>
                <label
                  htmlFor="salaryType"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  {t("teachers.register.fields.salaryType")}{" "}
                  <span className="text-red-500">*</span>
                </label>

                <select
                  id="salaryType"
                  name="salaryType"
                  value={formData.salaryType}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    {t("teachers.register.salaryTypeOptions.select")}
                  </option>
                  <option value="Fixed">
                    {t("teachers.register.salaryTypeOptions.fixed")}
                  </option>
                  <option value="PerStudent">
                    {t("teachers.register.salaryTypeOptions.perStudent")}
                  </option>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  {t("teachers.register.hints.salaryType")}
                </p>
              </div>

              {/* Salary Amount */}
              {currentSalaryType === "Fixed" && (
                <div>
                  <label
                    htmlFor="salaryAmount"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    {t("teachers.register.fields.salaryAmount")}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="salaryAmount"
                    name="salaryAmount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      formData.salaryAmount === 0 ? "" : formData.salaryAmount
                    }
                    onChange={handleChange}
                    placeholder={t(
                      "teachers.register.placeholders.salaryAmount",
                    )}
                    required={currentSalaryType === "Fixed"}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {t("teachers.register.hints.salaryAmount")}
                  </p>
                </div>
              )}

              {/* Fee Percentage */}
              {currentSalaryType === "PerStudent" && (
                <div>
                  <label
                    htmlFor="feePercentage"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    {t("teachers.register.fields.feePercentage")}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    id="feePercentage"
                    name="feePercentage"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={
                      formData.feePercentage === 0 ? "" : formData.feePercentage
                    }
                    onChange={handleChange}
                    placeholder={t(
                      "teachers.register.placeholders.feePercentage",
                    )}
                    required={currentSalaryType === "PerStudent"}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {t("teachers.register.hints.feePercentage")}
                  </p>
                </div>
              )}

              {!currentSalaryType && (
                <div className="col-span-2">
                  <p className="text-sm italic text-gray-500">
                    {t("teachers.register.hints.selectSalaryTypeFirst")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("teachers.register.sections.status")}
            </h2>

            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData((previous) => ({
                    ...previous,
                    isActive: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />

              <span className="text-sm font-medium text-gray-700">
                {t("teachers.register.checkbox.isActive")}
              </span>
            </label>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                setFormData({
                  firstName: "",
                  lastName: "",
                  gender: "",
                  phone: "",
                  email: "",
                  address: "",
                  salaryType: "",
                  salaryAmount: 0,
                  feePercentage: 0,
                  hireDate: "",
                  isActive: true,
                })
              }
              disabled={loading}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("teachers.register.buttons.clear")}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? t("teachers.register.buttons.registering")
                : t("teachers.register.buttons.register")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeacherRegister;
