import { useMemo } from 'react';
import {
  BookOpen,
  Users,
  GraduationCap,
  Banknote,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { Course, Enrollment, Lesson, NavSection, Student, Teacher } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';
import { ProgressBar } from '../components/ProgressBar';

interface DashboardPageProps {
  teachers: Teacher[];
  courses: Course[];
  lessons: Lesson[];
  students: Student[];
  enrollments: Enrollment[];
  onOpenNewEnrollment: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenCourseDetail: (courseId: string) => void;
}

export function DashboardPage({
  teachers,
  courses,
  lessons,
  students,
  enrollments,
  onOpenNewEnrollment,
  onNavigate,
  onOpenCourseDetail,
}: DashboardPageProps) {
  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );
  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const { paidRevenue, pendingRevenue, paidCount, pendingCount, avgProgress } = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let pCount = 0;
    let wCount = 0;
    let progSum = 0;

    for (const e of enrollments) {
      const course = courseMap.get(e.course_id);
      const price = course ? course.price : 0;
      if (e.payment_status === 'Төлөгдсөн') {
        paid += price;
        pCount += 1;
      } else {
        pending += price;
        wCount += 1;
      }
      progSum += e.progress_percent;
    }

    return {
      paidRevenue: paid,
      pendingRevenue: pending,
      paidCount: pCount,
      pendingCount: wCount,
      avgProgress: enrollments.length > 0 ? Math.round(progSum / enrollments.length) : 0,
    };
  }, [enrollments, courseMap]);

  const recentEnrollments = useMemo(() => {
    return [...enrollments]
      .sort((a, b) => b.enrolled_date.localeCompare(a.enrolled_date))
      .slice(0, 6);
  }, [enrollments]);

  const courseBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of enrollments) {
      counts.set(e.course_id, (counts.get(e.course_id) || 0) + 1);
    }
    const items = courses.map((c) => ({
      course: c,
      count: counts.get(c.id) || 0,
    }));
    items.sort((a, b) => b.count - a.count);
    const max = Math.max(1, ...items.map((i) => i.count));
    return { items, max };
  }, [courses, enrollments]);

  const metrics = [
    {
      label: 'Нийт сургалт',
      value: String(courses.length),
      sub: `${lessons.length} хичээлийн сэдэв`,
      icon: BookOpen,
      onClick: () => onNavigate('courses'),
    },
    {
      label: 'Нийт багш',
      value: String(teachers.length),
      sub: 'Идэвхтэй багш нар',
      icon: Users,
      onClick: () => onNavigate('teachers'),
    },
    {
      label: 'Нийт суралцагч',
      value: String(students.length),
      sub: `${enrollments.length} идэвхтэй бүртгэл`,
      icon: GraduationCap,
      onClick: () => onNavigate('students'),
    },
    {
      label: 'Нийт орлого',
      value: formatCurrency(paidRevenue),
      sub:
        pendingRevenue > 0
          ? `Хүлээгдэж буй: ${formatCurrency(pendingRevenue)}`
          : 'Бүх төлбөр төлөгдсөн',
      icon: Banknote,
      onClick: () => onNavigate('enrollments'),
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Metric Strip */}
      <section aria-label="Ерөнхий үзүүлэлтүүд" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              type="button"
              onClick={m.onClick}
              className="group text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-600">{m.label}</span>
                <span
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                    m.highlight
                      ? 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
                      : 'bg-slate-100 text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-600'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums truncate">
                {m.value}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums truncate">
                {m.sub}
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Content Grid: Recent Enrollments + Course Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Recent Enrollments Table */}
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Сүүлийн бүртгэлүүд
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Нийт {enrollments.length} элсэлтээс хамгийн сүүлийн {recentEnrollments.length} бүртгэл
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('enrollments')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
            >
              <span>Бүгдийг харах</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentEnrollments.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-slate-500">Одоогоор бүртгэл байхгүй байна.</p>
              <button
                type="button"
                onClick={onOpenNewEnrollment}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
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
                    <th className="py-3 px-3">Төлөв</th>
                    <th className="py-3 pl-3 pr-5 text-right">Явц</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentEnrollments.map((e) => {
                    const student = studentMap.get(e.student_id);
                    const course = courseMap.get(e.course_id);
                    return (
                      <tr
                        key={e.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                          {student?.full_name ?? 'Устгасан суралцагч'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-[220px]">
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
                        <td className="py-3 px-3 text-slate-500 font-mono text-xs tabular-nums whitespace-nowrap">
                          {formatDate(e.enrolled_date)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                          {course ? formatCurrency(course.price) : '—'}
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge status={e.payment_status} />
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <ProgressBar value={e.progress_percent} className="w-14 h-1.5" />
                            <span className="font-mono text-xs text-slate-600 tabular-nums w-8 text-right">
                              {e.progress_percent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Course Enrollment Distribution & Summary */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Сургалтын элсэлт
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Сургалт тус бүрийн суралцагчдын тоо
            </p>
          </div>

          <div className="p-5 space-y-4">
            {courseBreakdown.items.length === 0 ? (
              <p className="text-sm text-slate-500">Сургалт бүртгэгдээгүй байна.</p>
            ) : (
              courseBreakdown.items.map(({ course, count }) => {
                const widthPct = Math.round((count / courseBreakdown.max) * 100);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => onOpenCourseDetail(course.id)}
                    className="w-full text-left group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
                  >
                    <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                      <span className="font-medium text-slate-700 group-hover:text-indigo-600 truncate transition-colors">
                        {course.title}
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {count} суралцагч
                      </span>
                    </div>
                    <ProgressBar
                      value={count > 0 ? Math.max(8, widthPct) : 0}
                      className="w-full h-2"
                      barClassName="fill-indigo-600 group-hover:fill-indigo-500 transition-colors"
                    />
                  </button>
                );
              })
            )}
          </div>

          <div className="px-5 py-4 bg-slate-50/70 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-xs text-slate-500">Төлөгдсөн</div>
              <div className="mt-0.5 text-sm font-semibold text-emerald-700 font-mono tabular-nums">
                {paidCount}
              </div>
            </div>
            <div className="border-x border-slate-200/80">
              <div className="text-xs text-slate-500">Хүлээгдэж буй</div>
              <div className="mt-0.5 text-sm font-semibold text-amber-700 font-mono tabular-nums">
                {pendingCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Дундаж явц</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 font-mono tabular-nums">
                {avgProgress}%
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
