// src/pages/Classes/AddClass.tsx
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import { useCreateClass, type CreateClassData } from "@/api/classApi";
import { useNavigate } from "react-router-dom";

// ✅ Preserves the original friendly-error mapping for duplicate class names
const mapDuplicateError = (msg: string, t: (key: string) => string): string => {
  if (!msg) return msg;
  if (msg.includes("duplicate key") || msg.includes("UQ_")) {
    return t("classes.addClass.duplicateError");
  }
  return msg;
};

const AddClass = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Hook replaces createClass + local loading/error state
  const { create: createClass, loading, error: hookError } = useCreateClass();

  // Local UI state
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  // Combined error: local validation first, then hook error (with mapping)
  const error = localError || mapDuplicateError(hookError || "", t);

  const [formData, setFormData] = useState<Partial<CreateClassData>>({
    className: "",
    block: "",
    isActive: true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError("");
    setSuccess("");

    // Validate required fields (synchronous — no loading toggle needed)
    if (!formData.className || formData.className.trim() === "") {
      setLocalError(t("classes.addClass.errors.classNameRequired"));
      return;
    }

    // Prepare submit data
    const submitData: Partial<CreateClassData> = {
      className: formData.className,
      isActive: formData.isActive !== undefined ? formData.isActive : true,
    };

    // Only include block if it has a value
    if (formData.block && formData.block.trim() !== "") {
      submitData.block = formData.block;
    }

    const ok = await createClass(submitData as CreateClassData);
    if (!ok) return; // error surfaces via `error`

    setSuccess(t("classes.addClass.success"));
    setTimeout(() => {
      navigate("/classes/all");
    }, 1500);
  };

  return (
    <div className="p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {t("classes.addClass.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("classes.addClass.subtitle")}{" "}
            <span className="text-red-500">*</span>{" "}
            {t("classes.addClass.requiredNote")}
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
          {/* Class Name - Required */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("classes.addClass.fields.className")}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              name="className"
              type="text"
              value={formData.className || ""}
              onChange={handleChange}
              placeholder={t("classes.addClass.placeholders.className")}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-gray-500">
              {t("classes.addClass.hints.thisFieldRequired")}
            </p>
          </div>

          {/* Block - Optional (can be empty) */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t("classes.addClass.fields.block")}
            </label>
            <input
              name="block"
              type="text"
              value={formData.block || ""}
              onChange={handleChange}
              placeholder={t("classes.addClass.placeholders.block")}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-gray-500">{t("common.optional")}</p>
          </div>

          {/* Status */}
          <div className="mb-8 border-t border-gray-200 pt-8">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t("common.status")}
            </h2>
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="isActive"
                checked={
                  formData.isActive !== undefined ? formData.isActive : true
                }
                onChange={handleChange}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                {t("classes.addClass.checkbox.isActive")}
              </span>
            </label>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/classes/all")}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? t("classes.addClass.buttons.creating")
                : t("classes.addClass.buttons.create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddClass;
