import { useState, useMemo } from 'react';
import {
  ClipboardList,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Course, Enrollment, PaymentStatus, Student } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';
import { ProgressBar } from '../components/ProgressBar';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface EnrollmentsPageProps {
  enrollments: Enrollment[];
  students: Student[];
  courses: Course[];
  onTogglePayment: (id: string, nextStatus: PaymentStatus) => void;
  onUpdateProgress: (id: string, progress: number) => void;
  onEditEnrollment: (enrollment: Enrollment) => void;
  onDeleteEnrollment: (id: string) => void;
  onOpenNewEnrollment: () => void;
  onOpenCourseDetail: (courseId: string) => void;
}

export function EnrollmentsPage({
  enrollments,
  students,
  courses,
  onTogglePayment,
  onUpdateProgress,
  onEditEnrollment,
  onDeleteEnrollment,
  onOpenNewEnrollment,
  onOpenCourseDetail,
}: EnrollmentsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [deletingEnrollment, setDeletingEnrollment] = useState<Enrollment | null>(null);

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );
  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrollments
      .filter((e) => {
        if (statusFilter !== 'all' && e.payment_status !== statusFilter) return false;
        if (courseFilter !== 'all' && e.course_id !== courseFilter) return false;
        if (!q) return true;
        const sName = studentMap.get(e.student_id)?.full_name.toLowerCase() || '';
        const sPhone = studentMap.get(e.student_id)?.phone.toLowerCase() || '';
        const cTitle = courseMap.get(e.course_id)?.title.toLowerCase() || '';
        return sName.includes(q) || sPhone.includes(q) || cTitle.includes(q);
      })
      .sort((a, b) => b.enrolled_date.localeCompare(a.enrolled_date));
  }, [enrollments, search, statusFilter, courseFilter, studentMap, courseMap]);

  const totals = useMemo(() => {
    let paid = 0;
    let pending = 0;
    for (const e of filtered) {
      const price = courseMap.get(e.course_id)?.price || 0;
      if (e.payment_status === 'Төлөгдсөн') paid += price;
      else pending += price;
    }
    return { paid, pending };
  }, [filtered, courseMap]);

  return (
    <div className="space-y-5">
      {/* Filters Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Суралцагч, утас, сургалтаар хайх..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Сургалтаар шүүх"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 max-w-xs"
          >
            <option value="all">Бүх сургалт</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        {/* Segmented status filter */}
        <div className="flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['all', 'Төлөгдсөн', 'Хүлээгдэж буй'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'all' ? 'Бүгд' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Inline summary metadata bar */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500 tabular-nums px-1">
        <span>
          Шүүгдсэн бүртгэл:{' '}
          <strong className="font-mono font-semibold text-slate-800">{filtered.length}</strong>
        </span>
        <span className="text-slate-300" aria-hidden="true">·</span>
        <span>
          Төлөгдсөн дүн:{' '}
          <strong className="font-mono font-semibold text-emerald-700">
            {formatCurrency(totals.paid)}
          </strong>
        </span>
        <span className="text-slate-300" aria-hidden="true">·</span>
        <span>
          Хүлээгдэж буй:{' '}
          <strong className="font-mono font-semibold text-amber-700">
            {formatCurrency(totals.pending)}
          </strong>
        </span>
        <span className="text-slate-300 hidden md:inline" aria-hidden="true">·</span>
        <span className="hidden md:inline text-slate-400">
          Төлөв дээр дарж төлбөрийг шууд шинэчилнэ үү
        </span>
      </div>

      {/* Enrollments Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Бүртгэл олдсонгүй
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Шүүлтүүрээ өөрчлөх эсвэл шинэ бүртгэл нэмнэ үү.
            </p>
            <button
              type="button"
              onClick={onOpenNewEnrollment}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Шинэ бүртгэл нэмэх</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Суралцагч</th>
                  <th className="py-3 px-3">Сургалт</th>
                  <th className="py-3 px-3">Огноо</th>
                  <th className="py-3 px-3 text-right">Төлбөр</th>
                  <th className="py-3 px-3">Төлбөрийн төлөв</th>
                  <th className="py-3 px-3">Явц (%)</th>
                  <th className="py-3 pl-3 pr-5 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((enrollment) => {
                  const student = studentMap.get(enrollment.student_id);
                  const course = courseMap.get(enrollment.course_id);
                  const nextStatus: PaymentStatus =
                    enrollment.payment_status === 'Төлөгдсөн'
                      ? 'Хүлээгдэж буй'
                      : 'Төлөгдсөн';

                  return (
                    <tr
                      key={enrollment.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {student?.full_name ?? 'Устгасан суралцагч'}
                        </div>
                        <div className="text-xs font-mono text-slate-400 tabular-nums">
                          {student?.phone ?? ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 max-w-[240px]">
                        {course ? (
                          <button
                            type="button"
                            onClick={() => onOpenCourseDetail(course.id)}
                            className="truncate block max-w-full text-left hover:text-indigo-600 transition-colors"
                            title={course.title}
                          >
                            {course.title}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(enrollment.enrolled_date)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs font-medium text-slate-800 tabular-nums whitespace-nowrap">
                        {course ? formatCurrency(course.price) : '—'}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge
                          status={enrollment.payment_status}
                          onClick={() => onTogglePayment(enrollment.id, nextStatus)}
                          title={`"${nextStatus}" болгож өөрчлөх`}
                        />
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProgress(
                                enrollment.id,
                                enrollment.progress_percent - 10
                              )
                            }
                            disabled={enrollment.progress_percent <= 0}
                            className="w-6 h-6 rounded border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center transition-colors"
                            aria-label="Явц 10% бууруулах"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <ProgressBar
                            value={enrollment.progress_percent}
                            className="w-20 h-1.5"
                            barClassName={
                              enrollment.progress_percent === 100
                                ? 'fill-emerald-600'
                                : 'fill-indigo-600'
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProgress(
                                enrollment.id,
                                enrollment.progress_percent + 10
                              )
                            }
                            disabled={enrollment.progress_percent >= 100}
                            className="w-6 h-6 rounded border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center transition-colors"
                            aria-label="Явц 10% нэмэгдүүлэх"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums w-9 text-right">
                            {enrollment.progress_percent}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEnrollment(enrollment)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            aria-label="Бүртгэл засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingEnrollment(enrollment)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            aria-label="Бүртгэл устгах"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingEnrollment)}
        onClose={() => setDeletingEnrollment(null)}
        onConfirm={() => {
          if (deletingEnrollment) onDeleteEnrollment(deletingEnrollment.id);
        }}
        title="Бүртгэл устгах"
        message={`${
          deletingEnrollment
            ? studentMap.get(deletingEnrollment.student_id)?.full_name ?? 'Суралцагч'
            : ''
        }-ийн элсэлтийн бүртгэлийг устгах уу?`}
      />
    </div>
  );
}
