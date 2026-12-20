// src/pages/Classes/AllClasses.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // ✅ ADDED
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "@store/languageStore";
import {
  useClasses,
  useActiveClasses, // ✅ Added for active-only view
  useClassById,
  useDeleteClass,
  useUpdateClass,
  useUpdateClassStatus,
  type Class,
  type UpdateClassData,
} from "@/api/classApi";
import ClassUpdateModal from "@/components/classes/ClassUpdateModal";
import ClassDeleteModal from "@/components/classes/ClassDeleteModal";

const AllClasses = () => {
  const navigate = useNavigate(); // ✅ ADDED
  const { t } = useTranslation();
  const { language } = useLanguageStore();
  const isRtl = language === "fa";

  // ✅ Toggle state: false = active only, true = all classes
  const [showAll, setShowAll] = useState(true);

  // ✅ Hook for the all list (GET /classes)
  const {
    data: fetchedAllClasses,
    loading: loadingAll,
    error: errorAll,
    refetch: refetchAll,
  } = useClasses();

  // ✅ Hook for the active list (GET /classes/active)
  const {
    data: fetchedActiveClasses,
    loading: loadingActive,
    error: errorActive,
    refetch: refetchActive,
  } = useActiveClasses();

  // Combine based on toggle
  const fetchedClasses = showAll ? fetchedAllClasses : fetchedActiveClasses;
  const loading = showAll ? loadingAll : loadingActive;
  const fetchError = showAll ? errorAll : errorActive;
  const refetch = showAll ? refetchAll : refetchActive;

  // ✅ Mutation hooks
  const { remove, loading: deleting } = useDeleteClass();
  const { update } = useUpdateClass();
  const { updateStatus } = useUpdateClassStatus();

  // Local mirror (for optimistic status toggle)
  const [classes, setClasses] = useState<Class[]>([]);
  const [localError, setLocalError] = useState("");

  // Sync hook data → local mirror
  useEffect(() => {
    if (fetchedClasses) setClasses(fetchedClasses);
  }, [fetchedClasses]);

  // ✅ Refetch whenever the toggle changes so the newly selected list is fresh
  useEffect(() => {
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAll]);

  // Combined error
  const error = localError || fetchError || "";

  // Delete state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [classToDelete, setClassToDelete] = useState<Class | null>(null);

  // Update state — track ID, let the hook fetch fresh details
  const [classToUpdateId, setClassToUpdateId] = useState<string | null>(null);

  const { data: fetchedClassToUpdate, loading: updateLoading } = useClassById(
    classToUpdateId ?? "",
    !!classToUpdateId,
  );

  const classToUpdate: Class | null = classToUpdateId
    ? fetchedClassToUpdate?.id === classToUpdateId
      ? fetchedClassToUpdate
      : (classes.find((c) => c.id === classToUpdateId) ?? null)
    : null;

  const showUpdateModal = !!classToUpdateId && !!classToUpdate;

  // Status toggle per-row spinner
  const [statusLoading, setStatusLoading] = useState<string | null>(null);

  // Refresh
  const handleRefresh = () => {
    setLocalError("");
    refetch();
  };

  // Status toggle handler
  const handleToggleStatus = async (classItem: Class) => {
    const newStatus = !classItem.isActive;

    const confirmMsg = newStatus
      ? t("classes.allClasses.confirmActivate", { name: classItem.className })
      : t("classes.allClasses.confirmDeactivate", {
          name: classItem.className,
        });

    if (!confirm(confirmMsg)) {
      return;
    }

    setStatusLoading(classItem.id);
    const ok = await updateStatus(classItem.id, newStatus);
    setStatusLoading(null);

    if (!ok) {
      setLocalError(
        newStatus
          ? t("classes.allClasses.failedActivate")
          : t("classes.allClasses.failedDeactivate"),
      );
      return;
    }

    // Optimistic local update
    // Only remove from list if we are on the "Active" tab and deactivating
    if (!newStatus && !showAll) {
      setClasses((prev) => prev.filter((c) => c.id !== classItem.id));
    } else {
      setClasses((prev) =>
        prev.map((c) =>
          c.id === classItem.id ? { ...c, isActive: newStatus } : c,
        ),
      );
    }

    alert(
      newStatus
        ? t("classes.allClasses.activatedSuccess")
        : t("classes.allClasses.deactivatedSuccess"),
    );
  };

  // Delete handlers
  const handleDeleteClick = (classItem: Class) => {
    setClassToDelete(classItem);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!classToDelete) return;
    setLocalError("");
    const ok = await remove(classToDelete.id);

    if (ok) {
      setClasses((prev) => prev.filter((c) => c.id !== classToDelete.id));
      setShowDeleteModal(false);
      setClassToDelete(null);
    } else {
      setLocalError(t("classes.allClasses.failedDelete"));
      setShowDeleteModal(false);
      setClassToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setClassToDelete(null);
  };

  // Update handlers
  const handleUpdateClick = (classItem: Class) => {
    setClassToUpdateId(classItem.id);
  };

  const handleUpdateClass = async (id: string, data: UpdateClassData) => {
    const ok = await update(id, data);
    if (!ok) {
      throw new Error(t("classes.allClasses.failedUpdate"));
    }
    setClassToUpdateId(null);
    await refetch();
  };

  const handleCloseUpdate = () => {
    setClassToUpdateId(null);
  };

  if (loading && classes.length === 0) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-gray-500">
            {t("classes.allClasses.loading")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      {/* Modernized Header Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        {/* Segmented Control for Toggle */}
        <div className="inline-flex rounded-lg bg-gray-100 p-1">
          {/* Add Class Button */}
          <button
            onClick={() => navigate("/classes/add")} /* ✅ FIXED */
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 hover:shadow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            {t("classes.allClasses.addNew")}
          </button>
          <button
            type="button"
            onClick={() => {
              setLocalError("");
              setShowAll(true);
            }}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 ${
              showAll
                ? "bg-white text-gray-900 shadow-sm ring-1 ring-black/5"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
            }`}
          >
            {t("classes.allClasses.tabs.all")}
          </button>
          <button
            type="button"
            onClick={() => {
              setLocalError("");
              setShowAll(false);
            }}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 ${
              !showAll
                ? "bg-white text-gray-900 shadow-sm ring-1 ring-black/5"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
            }`}
          >
            {t("classes.allClasses.tabs.active")}
          </button>
        </div>
        <div className="hidden h-6 w-px bg-gray-300 sm:block" /> {/* Divider */}
        {/* Action Buttons */}
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              onClick={handleRefresh}
              className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              {t("common.retry")}
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {classes.length === 0 && !loading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">
            {showAll
              ? t("classes.allClasses.empty.allTitle")
              : t("classes.allClasses.empty.activeTitle")}
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            {showAll
              ? t("classes.allClasses.empty.allSubtitle")
              : t("classes.allClasses.empty.activeSubtitle")}
          </p>
          <button
            onClick={() => navigate("/classes/add")} /* ✅ FIXED */
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t("classes.allClasses.empty.addFirst")}
          </button>
        </div>
      )}

      {/* Classes Table */}
      {classes.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("classes.allClasses.table.className")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("classes.allClasses.table.block")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("common.status")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("classes.allClasses.table.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classes.map((classItem) => (
                  <tr
                    key={classItem.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-900">
                        {classItem.className}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      {classItem.block ? (
                        <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                          {classItem.block}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {classItem.isActive ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          <span className="mr-2 h-2 w-2 rounded-full bg-green-500" />
                          {t("classes.allClasses.status.active")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                          <span className="mr-2 h-2 w-2 rounded-full bg-red-500" />
                          {t("classes.allClasses.status.inactive")}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateClick(classItem)}
                          className="inline-flex items-center rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100"
                        >
                          <svg
                            className="mr-2 h-4 w-4"
                            xmlns="http://www.w3.org/2000/svg"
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
                          {t("classes.allClasses.actions.edit")}
                        </button>
                        <button
                          onClick={() => handleToggleStatus(classItem)}
                          disabled={statusLoading === classItem.id}
                          className={`inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            classItem.isActive
                              ? "bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700"
                              : "bg-green-50 text-green-600 hover:bg-green-100 hover:text-green-700"
                          }`}
                        >
                          {statusLoading === classItem.id ? (
                            <svg
                              className="h-4 w-4 animate-spin"
                              xmlns="http://www.w3.org/2000/svg"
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
                          ) : classItem.isActive ? (
                            <>
                              <svg
                                className="mr-2 h-4 w-4"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                                />
                              </svg>
                              {t("classes.allClasses.actions.deactivate")}
                            </>
                          ) : (
                            <>
                              <svg
                                className="mr-2 h-4 w-4"
                                xmlns="http://www.w3.org/2000/svg"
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
                              {t("classes.allClasses.actions.activate")}
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteClick(classItem)}
                          disabled={deleting}
                          className="inline-flex items-center rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <svg
                            className="mr-2 h-4 w-4"
                            xmlns="http://www.w3.org/2000/svg"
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
      <ClassDeleteModal
        isOpen={showDeleteModal}
        classItem={classToDelete}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
      />

      <ClassUpdateModal
        isOpen={showUpdateModal}
        classItem={classToUpdate}
        onClose={handleCloseUpdate}
        onUpdate={handleUpdateClass}
        isLoading={updateLoading}
      />
    </div>
  );
};

export default AllClasses;
