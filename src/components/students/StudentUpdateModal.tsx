// // src/components/students/StudentEnrollmentsModal.tsx
// import { useMemo } from "react";
// import { useTranslation } from "react-i18next";
// import { useLanguageStore } from "@store/languageStore";
// import { useNavigate } from "react-router-dom";
// import {
//   useStudentEnrollments,
//   type StudentEnrollment,
// } from "@/api/studentApi";

// interface StudentEnrollmentsModalProps {
//   isOpen: boolean;
//   studentId: string | null;
//   studentName: string;
//   student: any;
//   onClose: () => void;
// }

// const StudentEnrollmentsModal = ({
//   isOpen,
//   studentId,
//   studentName,
//   student,
//   onClose,
// }: StudentEnrollmentsModalProps) => {
//   const navigate = useNavigate();
//   const { t } = useTranslation();
//   const { language } = useLanguageStore();
//   const isRtl = language === "fa";

//   const {
//     data: rawEnrollments,
//     loading,
//     error: fetchError,
//     refetch,
//   } = useStudentEnrollments(studentId ?? "", isOpen && !!studentId);

//   const error = fetchError || "";

//   const enrollments = useMemo<StudentEnrollment[]>(() => {
//     if (!rawEnrollments) return [];
//     return rawEnrollments.map((enrollment) => ({
//       ...enrollment,
//       tuitionFee:
//         typeof enrollment.tuitionFee === "string"
//           ? parseFloat(enrollment.tuitionFee)
//           : enrollment.tuitionFee,
//       discount:
//         typeof enrollment.discount === "string"
//           ? parseFloat(enrollment.discount)
//           : enrollment.discount,
//       finalFee:
//         typeof enrollment.finalFee === "string"
//           ? parseFloat(enrollment.finalFee)
//           : enrollment.finalFee,
//       finalScore:
//         typeof enrollment.finalScore === "string"
//           ? parseFloat(enrollment.finalScore)
//           : enrollment.finalScore,
//       attendancePercentage:
//         typeof enrollment.attendancePercentage === "string"
//           ? parseFloat(enrollment.attendancePercentage)
//           : enrollment.attendancePercentage,
//     }));
//   }, [rawEnrollments]);

//   const handleNewEnrollment = () => {
//     if (studentId) {
//       onClose();
//       navigate(`/students/enroll/${studentId}`);
//     }
//   };

//   const handleRefresh = () => {
//     refetch();
//   };

//   const safeToFixed = (value: any, decimals: number = 2): string => {
//     if (value === null || value === undefined || value === "") {
//       return "0.00";
//     }
//     const num = typeof value === "number" ? value : parseFloat(value);
//     if (isNaN(num)) {
//       return "0.00";
//     }
//     return num.toFixed(decimals);
//   };

//   const formatCurrency = (value: any): string => {
//     return `$${safeToFixed(value)}`;
//   };

//   if (!isOpen) return null;

//   // Color logic — DB values, unchanged
//   const getStatusColor = (status: string) => {
//     switch (status) {
//       case "Studying":
//         return "bg-green-100 text-green-700";
//       case "Completed":
//         return "bg-blue-100 text-blue-700";
//       case "Dropped":
//         return "bg-red-100 text-red-700";
//       case "Pending":
//         return "bg-yellow-100 text-yellow-700";
//       default:
//         return "bg-gray-100 text-gray-700";
//     }
//   };

//   // Icon logic — DB values, unchanged
//   const getStatusIcon = (status: string) => {
//     switch (status) {
//       case "Studying":
//         return "📖";
//       case "Completed":
//         return "✅";
//       case "Dropped":
//         return "❌";
//       case "Pending":
//         return "⏳";
//       default:
//         return "📚";
//     }
//   };

//   // Display-only label — DB value stays English
//   const getStatusLabel = (status: string): string => {
//     switch (status) {
//       case "Studying":
//         return t("students.enrollmentsModal.statusOptions.studying");
//       case "Completed":
//         return t("students.enrollmentsModal.statusOptions.completed");
//       case "Dropped":
//         return t("students.enrollmentsModal.statusOptions.dropped");
//       case "Pending":
//         return t("students.enrollmentsModal.statusOptions.pending");
//       default:
//         return status;
//     }
//   };

//   const formatDate = (date: string) => {
//     if (!date) return t("common.na");
//     try {
//       return new Date(date).toLocaleDateString("en-US", {
//         year: "numeric",
//         month: "short",
//         day: "numeric",
//       });
//     } catch {
//       return t("students.enrollmentsModal.invalidDate");
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
//       <div
//         className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
//         dir={isRtl ? "rtl" : "ltr"}
//       >
//         {/* Header */}
//         <div className="mb-4 flex items-start justify-between">
//           <div className="flex-1">
//             <div className="flex items-center gap-3">
//               <h3 className="text-xl font-semibold text-gray-900">
//                 {t("students.enrollmentsModal.title")}
//               </h3>
//               <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
//                 {enrollments.length}
//               </span>
//             </div>
//             <p className="mt-1 text-sm text-gray-500">
//               {t("students.enrollmentsModal.subtitle", { name: studentName })}
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onClose}
//             className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
//           >
//             <svg
//               className="h-5 w-5"
//               xmlns="http://www.w3.org/2000/svg"
//               fill="none"
//               viewBox="0 0 24 24"
//               stroke="currentColor"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 strokeWidth={2}
//                 d="M6 18L18 6M6 6l12 12"
//               />
//             </svg>
//           </button>
//         </div>

//         {/* Action Buttons */}
//         <div className="mb-4 flex flex-wrap gap-3">
//           <button
//             onClick={handleNewEnrollment}
//             className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
//           >
//             <svg
//               className="mr-2 h-4 w-4"
//               xmlns="http://www.w3.org/2000/svg"
//               fill="none"
//               viewBox="0 0 24 24"
//               stroke="currentColor"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 strokeWidth={2}
//                 d="M12 4v16m8-8H4"
//               />
//             </svg>
//             {t("students.enrollmentsModal.buttons.newEnrollment")}
//           </button>
//           <button
//             onClick={handleRefresh}
//             disabled={loading}
//             className="inline-flex items-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             <svg
//               className="mr-2 h-4 w-4"
//               xmlns="http://www.w3.org/2000/svg"
//               fill="none"
//               viewBox="0 0 24 24"
//               stroke="currentColor"
//             >
//               <path
//                 strokeLinecap="round"
//                 strokeLinejoin="round"
//                 strokeWidth={2}
//                 d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
//               />
//             </svg>
//             {t("students.enrollmentsModal.buttons.refresh")}
//           </button>
//         </div>

//         {/* Loading */}
//         {loading && (
//           <div className="flex justify-center py-8">
//             <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
//           </div>
//         )}

//         {/* Error */}
//         {error && (
//           <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4">
//             <p className="text-sm font-medium text-red-700">{error}</p>
//           </div>
//         )}

//         {/* Empty State */}
//         {!loading && enrollments.length === 0 && (
//           <div className="rounded-lg bg-gray-50 p-8 text-center">
//             <div className="mb-4 text-4xl">📚</div>
//             <h4 className="text-lg font-semibold text-gray-900">
//               {t("students.enrollmentsModal.empty.title")}
//             </h4>
//             <p className="mt-2 text-sm text-gray-500">
//               {t("students.enrollmentsModal.empty.subtitle")}
//             </p>
//             <button
//               onClick={handleNewEnrollment}
//               className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
//             >
//               <svg
//                 className="mr-2 h-4 w-4"
//                 xmlns="http://www.w3.org/2000/svg"
//                 fill="none"
//                 viewBox="0 0 24 24"
//                 stroke="currentColor"
//               >
//                 <path
//                   strokeLinecap="round"
//                   strokeLinejoin="round"
//                   strokeWidth={2}
//                   d="M12 4v16m8-8H4"
//                 />
//               </svg>
//               {t("students.enrollmentsModal.empty.enrollNow")}
//             </button>
//           </div>
//         )}

//         {/* Enrollments List */}
//         {!loading && enrollments.length > 0 && (
//           <div className="space-y-4">
//             {enrollments.map((enrollment) => (
//               <div
//                 key={enrollment.id}
//                 className="rounded-lg border border-gray-200 p-4 transition hover:bg-gray-50"
//               >
//                 <div className="flex flex-wrap items-start justify-between gap-4">
//                   <div className="flex-1">
//                     <div className="flex items-center gap-3">
//                       <span className="text-2xl">
//                         {getStatusIcon(enrollment.status)}
//                       </span>
//                       <div>
//                         <h4 className="font-semibold text-gray-900">
//                           {enrollment.book?.name ||
//                             t("students.enrollmentsModal.unknownBook")}
//                         </h4>
//                         <div className="mt-1 flex flex-wrap items-center gap-2">
//                           <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-800">
//                             {enrollment.book?.code || t("common.na")}
//                           </span>
//                           <span className="text-xs text-gray-500">
//                             {t("students.enrollmentsModal.labels.level")}:{" "}
//                             {enrollment.book?.level || t("common.na")}
//                           </span>
//                           <span className="text-xs text-gray-500">
//                             {t("students.enrollmentsModal.labels.category")}:{" "}
//                             {enrollment.book?.category || t("common.na")}
//                           </span>
//                         </div>
//                       </div>
//                     </div>
//                     <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
//                       <span>
//                         <span className="font-medium">
//                           {t("students.enrollmentsModal.labels.teacher")}:
//                         </span>{" "}
//                         {enrollment.teacher?.firstName || t("common.na")}{" "}
//                         {enrollment.teacher?.lastName || ""}
//                       </span>
//                       <span>
//                         <span className="font-medium">
//                           {t("students.enrollmentsModal.labels.timetable")}:
//                         </span>{" "}
//                         {enrollment.timetable || t("common.na")}
//                       </span>
//                     </div>
//                     <div className="mt-1 flex flex-wrap gap-4 text-sm text-gray-600">
//                       <span>
//                         <span className="font-medium">
//                           {t("students.enrollmentsModal.labels.start")}:
//                         </span>{" "}
//                         {formatDate(enrollment.startDate)}
//                       </span>
//                       <span>
//                         <span className="font-medium">
//                           {t("students.enrollmentsModal.labels.expectedEnd")}:
//                         </span>{" "}
//                         {formatDate(enrollment.expectedEndDate)}
//                       </span>
//                       {enrollment.completedDate && (
//                         <span>
//                           <span className="font-medium">
//                             {t("students.enrollmentsModal.labels.completed")}:
//                           </span>{" "}
//                           {formatDate(enrollment.completedDate)}
//                         </span>
//                       )}
//                     </div>
//                     {enrollment.remarks && (
//                       <div className="mt-2 text-sm text-gray-500">
//                         <span className="font-medium">
//                           {t("students.enrollmentsModal.labels.remarks")}:
//                         </span>{" "}
//                         {enrollment.remarks}
//                       </div>
//                     )}
//                   </div>
//                   <div className="flex flex-col items-end gap-2">
//                     <span
//                       className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
//                         enrollment.status,
//                       )}`}
//                     >
//                       <span className="mr-2 h-2 w-2 rounded-full bg-current" />
//                       {getStatusLabel(enrollment.status)}
//                     </span>
//                     <div className="text-sm">
//                       <span className="font-medium text-gray-900">
//                         {formatCurrency(enrollment.finalFee)}
//                       </span>
//                       {enrollment.discount && enrollment.discount > 0 && (
//                         <span className="ml-2 text-xs text-gray-500 line-through">
//                           {formatCurrency(enrollment.tuitionFee)}
//                         </span>
//                       )}
//                     </div>
//                     <div className="flex flex-wrap items-center gap-2 text-xs">
//                       {enrollment.finalScore && enrollment.finalScore > 0 && (
//                         <span className="rounded-full bg-blue-100 px-2.5 py-1 font-medium text-blue-700">
//                           {t("students.enrollmentsModal.badges.score", {
//                             value:
//                               typeof enrollment.finalScore === "number"
//                                 ? enrollment.finalScore
//                                 : parseFloat(enrollment.finalScore || "0"),
//                           })}
//                         </span>
//                       )}
//                       {enrollment.attendancePercentage &&
//                         enrollment.attendancePercentage > 0 && (
//                           <span className="rounded-full bg-green-100 px-2.5 py-1 font-medium text-green-700">
//                             {t("students.enrollmentsModal.badges.attendance", {
//                               value:
//                                 typeof enrollment.attendancePercentage ===
//                                 "number"
//                                   ? enrollment.attendancePercentage
//                                   : parseFloat(
//                                       enrollment.attendancePercentage || "0",
//                                     ),
//                             })}
//                           </span>
//                         )}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}

//         {/* Close Button */}
//         <div className="mt-6 border-t border-gray-200 pt-4">
//           <button
//             type="button"
//             onClick={onClose}
//             className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
//           >
//             {t("common.close")}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default StudentEnrollmentsModal;
