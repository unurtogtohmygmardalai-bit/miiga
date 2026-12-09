import React, { useState, useEffect } from 'react';
import { Course, Enrollment, PaymentStatus, Student } from '../types';
import { formatCurrency, todayISO } from '../utils/format';
import { Modal } from './Modal';

interface EnrollmentFormModalProps {
  open: boolean;
  onClose: () => void;
  students: Student[];
  courses: Course[];
  existingEnrollments: Enrollment[];
  editingEnrollment?: Enrollment | null;
  defaultStudentId?: string;
  defaultCourseId?: string;
  onSubmit: (data: Omit<Enrollment, 'id'>, editingId?: string) => void;
}

export function EnrollmentFormModal({
  open,
  onClose,
  students,
  courses,
  existingEnrollments,
  editingEnrollment,
  defaultStudentId,
  defaultCourseId,
  onSubmit,
}: EnrollmentFormModalProps) {
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [enrolledDate, setEnrolledDate] = useState(todayISO());
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Хүлээгдэж буй');
  const [progressPercent, setProgressPercent] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingEnrollment) {
      setStudentId(editingEnrollment.student_id);
      setCourseId(editingEnrollment.course_id);
      setEnrolledDate(editingEnrollment.enrolled_date);
      setPaymentStatus(editingEnrollment.payment_status);
      setProgressPercent(editingEnrollment.progress_percent);
    } else {
      setStudentId(defaultStudentId || students[0]?.id || '');
      setCourseId(defaultCourseId || courses[0]?.id || '');
      setEnrolledDate(todayISO());
      setPaymentStatus('Хүлээгдэж буй');
      setProgressPercent(0);
    }
    setError('');
  }, [open, editingEnrollment, defaultStudentId, defaultCourseId, students, courses]);

  const selectedCourse = courses.find((c) => c.id === courseId);

  const isDuplicate =
    !editingEnrollment &&
    Boolean(studentId && courseId) &&
    existingEnrollments.some(
      (e) => e.student_id === studentId && e.course_id === courseId
    );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) {
      setError('Суралцагч сонгоно уу.');
      return;
    }
    if (!courseId) {
      setError('Сургалт сонгоно уу.');
      return;
    }
    if (!enrolledDate) {
      setError('Бүртгэлийн огноо оруулна уу.');
      return;
    }
    onSubmit(
      {
        student_id: studentId,
        course_id: courseId,
        enrolled_date: enrolledDate,
        payment_status: paymentStatus,
        progress_percent: progressPercent,
      },
      editingEnrollment?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEnrollment ? 'Бүртгэл засах' : 'Шинэ бүртгэл нэмэх'}
      description={
        editingEnrollment
          ? 'Элсэлтийн төлбөрийн төлөв болон явцыг шинэчлэх.'
          : 'Суралцагчийг сургалтад холбож шинээр элсүүлэх.'
      }
    >
      {students.length === 0 || courses.length === 0 ? (
        <div className="py-4 text-sm text-slate-600">
          Бүртгэл үүсгэхийн тулд эхлээд дор хаяж нэг суралцагч болон нэг сургалт нэмсэн байх шаардлагатай.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="enroll-student" className="block text-sm font-medium text-slate-700 mb-1.5">
              Суралцагч
            </label>
            <select
              id="enroll-student"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="enroll-course" className="block text-sm font-medium text-slate-700 mb-1.5">
              Сургалт
            </label>
            <select
              id="enroll-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} — {formatCurrency(c.price)}
                </option>
              ))}
            </select>
            {selectedCourse && (
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                Хугацаа: {selectedCourse.duration} · Төлбөр: {formatCurrency(selectedCourse.price)}
              </p>
            )}
          </div>

          {isDuplicate && (
            <div className="px-3.5 py-2.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
              Анхааруулга: Энэ суралцагч уг сургалтад өмнө нь бүртгүүлсэн байна. Дахин нэмэх бол хадгалах товчийг дарна уу.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="enroll-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                Бүртгүүлсэн огноо
              </label>
              <input
                id="enroll-date"
                type="date"
                value={enrolledDate}
                onChange={(e) => setEnrolledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="enroll-payment" className="block text-sm font-medium text-slate-700 mb-1.5">
                Төлбөрийн төлөв
              </label>
              <select
                id="enroll-payment"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="Төлөгдсөн">Төлөгдсөн</option>
                <option value="Хүлээгдэж буй">Хүлээгдэж буй</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="enroll-progress" className="text-sm font-medium text-slate-700">
                Суралцах явц
              </label>
              <span className="text-sm font-mono font-medium text-indigo-600 tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <input
              id="enroll-progress"
              type="range"
              min={0}
              max={100}
              step={5}
              value={progressPercent}
              onChange={(e) => setProgressPercent(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Цуцлах
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              {editingEnrollment ? 'Хадгалах' : 'Бүртгэх'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
