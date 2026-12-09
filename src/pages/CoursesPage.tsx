import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Course, Enrollment, Lesson, Student, Teacher } from '../types';
import {
  formatCurrency,
  formatDate,
  formatMinutes,
  getInitials,
  isSafeHttpUrl,
} from '../utils/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { ProgressBar } from '../components/ProgressBar';

interface CoursesPageProps {
  courses: Course[];
  teachers: Teacher[];
  lessons: Lesson[];
  students: Student[];
  enrollments: Enrollment[];
  selectedCourseId: string | null;
  onSelectCourse: (courseId: string | null) => void;
  onAddCourse: (data: Omit<Course, 'id'>) => void;
  onUpdateCourse: (id: string, data: Omit<Course, 'id'>) => void;
  onDeleteCourse: (id: string) => void;
  onAddLesson: (data: Omit<Lesson, 'id'>) => void;
  onUpdateLesson: (id: string, data: Omit<Lesson, 'id'>) => void;
  onDeleteLesson: (id: string) => void;
  onOpenEnrollForCourse: (courseId: string) => void;
  triggerNewCourse?: number;
}

export function CoursesPage({
  courses,
  teachers,
  lessons,
  students,
  enrollments,
  selectedCourseId,
  onSelectCourse,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onOpenEnrollForCourse,
  triggerNewCourse = 0,
}: CoursesPageProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [detailTab, setDetailTab] = useState<'lessons' | 'students'>('lessons');

  // Course modal state
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);

  // Course form fields
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cPrice, setCPrice] = useState('');
  const [cDuration, setCDuration] = useState('');
  const [cTeacherId, setCTeacherId] = useState('');
  const [cError, setCError] = useState('');

  // Lesson inline form / edit modal state
  const [lNumber, setLNumber] = useState('1');
  const [lTitle, setLTitle] = useState('');
  const [lMinutes, setLMinutes] = useState('90');
  const [lUrl, setLUrl] = useState('');
  const [lError, setLError] = useState('');
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<Lesson | null>(null);

  const teacherMap = useMemo(
    () => new Map(teachers.map((t) => [t.id, t])),
    [teachers]
  );
  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCTitle('');
    setCDesc('');
    setCPrice('');
    setCDuration('');
    setCTeacherId(teachers[0]?.id || '');
    setCError('');
    setCourseModalOpen(true);
  };

  useEffect(() => {
    if (triggerNewCourse > 0) {
      openCreateCourse();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerNewCourse]);

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCTitle(course.title);
    setCDesc(course.description);
    setCPrice(String(course.price));
    setCDuration(course.duration);
    setCTeacherId(course.teacher_id);
    setCError('');
    setCourseModalOpen(true);
  };

  const handleSaveCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = cTitle.trim();
    const numericPrice = Number(cPrice.replace(/[\s,]/g, ''));
    if (!trimmedTitle) {
      setCError('Сургалтын нэр оруулна уу.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setCError('Зөв төлбөрийн дүн оруулна уу.');
      return;
    }
    if (!cDuration.trim()) {
      setCError('Сургалтын хугацаа оруулна уу.');
      return;
    }
    const payload: Omit<Course, 'id'> = {
      title: trimmedTitle,
      description: cDesc.trim(),
      price: Math.round(numericPrice),
      duration: cDuration.trim(),
      teacher_id: cTeacherId,
    };
    if (editingCourse) {
      onUpdateCourse(editingCourse.id, payload);
    } else {
      onAddCourse(payload);
    }
    setCourseModalOpen(false);
  };

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const selectedCourseLessons = useMemo(() => {
    if (!selectedCourse) return [];
    return lessons
      .filter((l) => l.course_id === selectedCourse.id)
      .sort((a, b) => a.lesson_number - b.lesson_number);
  }, [lessons, selectedCourse]);

  const selectedCourseEnrollments = useMemo(() => {
    if (!selectedCourse) return [];
    return enrollments
      .filter((e) => e.course_id === selectedCourse.id)
      .sort((a, b) => b.enrolled_date.localeCompare(a.enrolled_date));
  }, [enrollments, selectedCourse]);

  useEffect(() => {
    if (!selectedCourse) return;
    const maxNum = selectedCourseLessons.reduce(
      (acc, l) => Math.max(acc, l.lesson_number),
      0
    );
    if (!editingLesson) {
      setLNumber(String(maxNum + 1));
    }
  }, [selectedCourse, selectedCourseLessons, editingLesson]);

  const handleAddLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    const num = Number(lNumber);
    const mins = Number(lMinutes);
    const urlTrimmed = lUrl.trim();

    if (!lTitle.trim()) {
      setLError('Хичээлийн сэдвийн нэр оруулна уу.');
      return;
    }
    if (!Number.isInteger(num) || num < 1) {
      setLError('Хичээлийн дугаар 1 буюу түүнээс дээш бүхэл тоо байна.');
      return;
    }
    if (!Number.isFinite(mins) || mins <= 0) {
      setLError('Үргэлжлэх хугацааг минутаар зөв оруулна уу.');
      return;
    }
    if (urlTrimmed && !isSafeHttpUrl(urlTrimmed)) {
      setLError('Материалын холбоос http:// эсвэл https://-ээр эхэлсэн байх ёстой.');
      return;
    }

    const payload: Omit<Lesson, 'id'> = {
      course_id: selectedCourse.id,
      lesson_number: num,
      title: lTitle.trim(),
      duration_minutes: Math.round(mins),
      materials_url: urlTrimmed,
    };

    if (editingLesson) {
      onUpdateLesson(editingLesson.id, payload);
      setEditingLesson(null);
    } else {
      onAddLesson(payload);
    }
    setLTitle('');
    setLMinutes('90');
    setLUrl('');
    setLError('');
  };

  const startEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setLNumber(String(lesson.lesson_number));
    setLTitle(lesson.title);
    setLMinutes(String(lesson.duration_minutes));
    setLUrl(lesson.materials_url);
    setLError('');
  };

  const cancelEditLesson = () => {
    setEditingLesson(null);
    const maxNum = selectedCourseLessons.reduce(
      (acc, l) => Math.max(acc, l.lesson_number),
      0
    );
    setLNumber(String(maxNum + 1));
    setLTitle('');
    setLMinutes('90');
    setLUrl('');
    setLError('');
  };

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (teacherFilter !== 'all' && c.teacher_id !== teacherFilter) return false;
      if (!q) return true;
      const teacherName = teacherMap.get(c.teacher_id)?.full_name.toLowerCase() || '';
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        teacherName.includes(q)
      );
    });
  }, [courses, search, teacherFilter, teacherMap]);

  const lessonCountByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of lessons) map.set(l.course_id, (map.get(l.course_id) || 0) + 1);
    return map;
  }, [lessons]);

  const enrollCountByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of enrollments) map.set(e.course_id, (map.get(e.course_id) || 0) + 1);
    return map;
  }, [enrollments]);

  // Course Detail & Curriculum View
  if (selectedCourse) {
    const assignedTeacher = teacherMap.get(selectedCourse.teacher_id);
    const totalMinutes = selectedCourseLessons.reduce(
      (sum, l) => sum + l.duration_minutes,
      0
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onSelectCourse(null);
              cancelEditLesson();
              setDetailTab('lessons');
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Бүх сургалт руу буцах</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenEnrollForCourse(selectedCourse.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Суралцагч элсүүлэх</span>
            </button>
            <button
              type="button"
              onClick={() => openEditCourse(selectedCourse)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Засах</span>
            </button>
            <button
              type="button"
              onClick={() => setDeletingCourse(selectedCourse)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-600 bg-white border border-slate-200 rounded-lg hover:bg-rose-50 hover:border-rose-200 transition-colors whitespace-nowrap shrink-0"
              aria-label="Сургалт устгах"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Course Summary Header Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="min-w-0 max-w-3xl">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {selectedCourse.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {selectedCourse.description || 'Тайлбар оруулаагүй байна.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold flex items-center justify-center">
                    {assignedTeacher ? getInitials(assignedTeacher.full_name) : '?'}
                  </span>
                  <span>
                    <span className="text-slate-400">Багш: </span>
                    <span className="font-medium text-slate-900">
                      {assignedTeacher ? assignedTeacher.full_name : 'Томилогдоогүй'}
                    </span>
                  </span>
                </div>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="tabular-nums">Хугацаа: {selectedCourse.duration}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {selectedCourseLessons.length} хичээл ({formatMinutes(totalMinutes)})
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {selectedCourseEnrollments.length} суралцагч
                </span>
              </div>
            </div>

            <div className="lg:text-right shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
              <div className="text-xs font-medium text-slate-500">Сургалтын төлбөр</div>
              <div className="mt-1 text-2xl font-bold font-mono text-indigo-600 tabular-nums">
                {formatCurrency(selectedCourse.price)}
              </div>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setDetailTab('lessons')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              detailTab === 'lessons'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Хичээлийн сэдэв ({selectedCourseLessons.length})
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('students')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              detailTab === 'students'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Элссэн суралцагчид ({selectedCourseEnrollments.length})
          </button>
        </div>

        {detailTab === 'lessons' ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            {/* Curriculum list */}
            <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h3 className="text-base font-semibold text-slate-900">
                  Хичээлийн хөтөлбөр
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Нийт {formatMinutes(totalMinutes)}
                </span>
              </div>

              {selectedCourseLessons.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-slate-500">
                  Энэ сургалтад хичээлийн сэдэв хараахан нэмээгүй байна. Баруун талын маягтаас эхний сэдвээ нэмнэ үү.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {selectedCourseLessons.map((lesson) => (
                    <li
                      key={lesson.id}
                      className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        editingLesson?.id === lesson.id ? 'bg-indigo-50/50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {String(lesson.lesson_number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900">
                            {lesson.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                            <span>{lesson.duration_minutes} минут</span>
                            {lesson.materials_url && isSafeHttpUrl(lesson.materials_url) && (
                              <>
                                <span aria-hidden="true">·</span>
                                <a
                                  href={lesson.materials_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium"
                                >
                                  <span>Материал үзэх</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditLesson(lesson)}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          aria-label="Сэдэв засах"
                          title="Засах"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingLesson(lesson)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          aria-label="Сэдэв устгах"
                          title="Устгах"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Add / Edit Lesson Form */}
            <section className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900">
                {editingLesson ? 'Хичээлийн сэдэв засах' : 'Шинэ хичээл нэмэх'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {editingLesson
                  ? 'Сонгосон хичээлийн мэдээллийг шинэчилнэ үү.'
                  : 'Уг сургалтын хөтөлбөрт шинэ сэдэв бүртгэх.'}
              </p>

              <form onSubmit={handleAddLessonSubmit} className="mt-4 space-y-3.5">
                {lError && (
                  <div className="px-3 py-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
                    {lError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="lesson-num" className="block text-xs font-medium text-slate-700 mb-1">
                      Дугаар
                    </label>
                    <input
                      id="lesson-num"
                      type="number"
                      min={1}
                      value={lNumber}
                      onChange={(e) => setLNumber(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="lesson-min" className="block text-xs font-medium text-slate-700 mb-1">
                      Хугацаа (мин)
                    </label>
                    <input
                      id="lesson-min"
                      type="number"
                      min={5}
                      step={5}
                      value={lMinutes}
                      onChange={(e) => setLMinutes(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="lesson-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Сэдвийн нэр
                  </label>
                  <input
                    id="lesson-title"
                    type="text"
                    value={lTitle}
                    onChange={(e) => setLTitle(e.target.value)}
                    placeholder="Жишээ: Төлөвийн удирдлага ба Hooks"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="lesson-url" className="block text-xs font-medium text-slate-700 mb-1">
                    Материалын холбоос (заавал биш)
                  </label>
                  <input
                    id="lesson-url"
                    type="url"
                    value={lUrl}
                    onChange={(e) => setLUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{editingLesson ? 'Шинэчлэх' : 'Сэдэв нэмэх'}</span>
                  </button>
                  {editingLesson && (
                    <button
                      type="button"
                      onClick={cancelEditLesson}
                      className="px-3 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      Болих
                    </button>
                  )}
                </div>
              </form>
            </section>
          </div>
        ) : (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {selectedCourseEnrollments.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-slate-500">
                  Энэ сургалтад одоогоор элссэн суралцагч алга.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenEnrollForCourse(selectedCourse.id)}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Суралцагч элсүүлэх</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 pl-5 pr-3">Суралцагч</th>
                      <th className="py-3 px-3">Утас</th>
                      <th className="py-3 px-3">Элссэн огноо</th>
                      <th className="py-3 px-3">Төлбөр</th>
                      <th className="py-3 pl-3 pr-5 text-right">Явц</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {selectedCourseEnrollments.map((e) => {
                      const student = studentMap.get(e.student_id);
                      return (
                        <tr key={e.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                            {student?.full_name ?? 'Устгасан суралцагч'}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums">
                            {student?.phone ?? '—'}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-500 tabular-nums">
                            {formatDate(e.enrolled_date)}
                          </td>
                          <td className="py-3 px-3">
                            <StatusBadge status={e.payment_status} />
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <ProgressBar value={e.progress_percent} className="w-20 h-1.5" />
                              <span className="font-mono text-xs text-slate-600 tabular-nums w-9 text-right">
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
        )}

        {/* Modals inside detail view */}
        <CourseModal
          open={courseModalOpen}
          onClose={() => setCourseModalOpen(false)}
          editingCourse={editingCourse}
          teachers={teachers}
          title={cTitle}
          setTitle={setCTitle}
          desc={cDesc}
          setDesc={setCDesc}
          price={cPrice}
          setPrice={setCPrice}
          duration={cDuration}
          setDuration={setCDuration}
          teacherId={cTeacherId}
          setTeacherId={setCTeacherId}
          error={cError}
          onSubmit={handleSaveCourse}
        />

        <ConfirmDialog
          open={Boolean(deletingCourse)}
          onClose={() => setDeletingCourse(null)}
          onConfirm={() => {
            if (deletingCourse) {
              onDeleteCourse(deletingCourse.id);
              onSelectCourse(null);
            }
          }}
          title="Сургалт устгах"
          message={`"${deletingCourse?.title}" сургалтыг устгах уу? Холбоотой бүх хичээлийн сэдэв болон элсэлтийн бүртгэлүүд мөн устгагдана.`}
        />

        <ConfirmDialog
          open={Boolean(deletingLesson)}
          onClose={() => setDeletingLesson(null)}
          onConfirm={() => {
            if (deletingLesson) {
              if (editingLesson?.id === deletingLesson.id) cancelEditLesson();
              onDeleteLesson(deletingLesson.id);
            }
          }}
          title="Хичээлийн сэдэв устгах"
          message={`"${deletingLesson?.title}" сэдвийг хөтөлбөрөөс устгах уу?`}
        />
      </div>
    );
  }

  // Courses Catalog Grid / List View
  return (
    <div className="space-y-5">
      {/* Filter & Controls Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Сургалт эсвэл багшаар хайх..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            aria-label="Багшаар шүүх"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="all">Бүх багш нар</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-auto">
          <div className="flex items-center p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Карт харагдац"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Карт</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label="Жагсаалт харагдац"
            >
              <List className="w-3.5 h-3.5" />
              <span>Жагсаалт</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Тохирох сургалт олдсонгүй
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Хайлтын утгаа өөрчлөх эсвэл шинэ сургалт нэмнэ үү.
          </p>
          <button
            type="button"
            onClick={openCreateCourse}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Шинэ сургалт нэмэх</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCourses.map((course) => {
            const teacher = teacherMap.get(course.teacher_id);
            const lessonCount = lessonCountByCourse.get(course.id) || 0;
            const studentCount = enrollCountByCourse.get(course.id) || 0;

            return (
              <article
                key={course.id}
                className="group bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-indigo-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course.id)}
                      className="text-left text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                    >
                      {course.title}
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCourse(course)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                        aria-label="Засах"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCourse(course)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        aria-label="Устгах"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-sm text-slate-500 line-clamp-2 leading-relaxed">
                    {course.description || 'Тайлбар оруулаагүй байна.'}
                  </p>

                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{course.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lessonCount} хичээл</span>
                    <span aria-hidden="true">·</span>
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{studentCount} суралцагч</span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">Багш</div>
                    <div className="text-xs font-medium text-slate-700 truncate">
                      {teacher ? teacher.full_name : 'Томилогдоогүй'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold font-mono text-slate-900 tabular-nums">
                      {formatCurrency(course.price)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course.id)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Хөтөлбөр үзэх →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Сургалтын нэр</th>
                  <th className="py-3 px-3">Багш</th>
                  <th className="py-3 px-3">Хугацаа</th>
                  <th className="py-3 px-3 text-right">Хичээл</th>
                  <th className="py-3 px-3 text-right">Суралцагч</th>
                  <th className="py-3 px-3 text-right">Төлбөр</th>
                  <th className="py-3 pl-3 pr-5 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCourses.map((course) => {
                  const teacher = teacherMap.get(course.teacher_id);
                  const lessonCount = lessonCountByCourse.get(course.id) || 0;
                  const studentCount = enrollCountByCourse.get(course.id) || 0;
                  return (
                    <tr key={course.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course.id)}
                          className="font-semibold text-slate-900 hover:text-indigo-600 text-left transition-colors"
                        >
                          {course.title}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        {teacher ? teacher.full_name : 'Томилогдоогүй'}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        {course.duration}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {lessonCount}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {studentCount}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(course.price)}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course.id)}
                            className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                          >
                            Хөтөлбөр
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditCourse(course)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            aria-label="Засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCourse(course)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            aria-label="Устгах"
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
        </div>
      )}

      <CourseModal
        open={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        editingCourse={editingCourse}
        teachers={teachers}
        title={cTitle}
        setTitle={setCTitle}
        desc={cDesc}
        setDesc={setCDesc}
        price={cPrice}
        setPrice={setCPrice}
        duration={cDuration}
        setDuration={setCDuration}
        teacherId={cTeacherId}
        setTeacherId={setCTeacherId}
        error={cError}
        onSubmit={handleSaveCourse}
      />

      <ConfirmDialog
        open={Boolean(deletingCourse)}
        onClose={() => setDeletingCourse(null)}
        onConfirm={() => {
          if (deletingCourse) onDeleteCourse(deletingCourse.id);
        }}
        title="Сургалт устгах"
        message={`"${deletingCourse?.title}" сургалтыг устгах уу? Холбоотой бүх хичээлийн сэдэв болон элсэлтийн бүртгэлүүд мөн устгагдана.`}
      />
    </div>
  );
}

interface CourseModalProps {
  open: boolean;
  onClose: () => void;
  editingCourse: Course | null;
  teachers: Teacher[];
  title: string;
  setTitle: (v: string) => void;
  desc: string;
  setDesc: (v: string) => void;
  price: string;
  setPrice: (v: string) => void;
  duration: string;
  setDuration: (v: string) => void;
  teacherId: string;
  setTeacherId: (v: string) => void;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
}

function CourseModal({
  open,
  onClose,
  editingCourse,
  teachers,
  title,
  setTitle,
  desc,
  setDesc,
  price,
  setPrice,
  duration,
  setDuration,
  teacherId,
  setTeacherId,
  error,
  onSubmit,
}: CourseModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCourse ? 'Сургалт засах' : 'Шинэ сургалт нэмэх'}
      description="Сургалтын үндсэн мэдээлэл болон хариуцах багшийг тохируулна уу."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="course-title" className="block text-sm font-medium text-slate-700 mb-1.5">
            Сургалтын нэр
          </label>
          <input
            id="course-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Жишээ: React & TypeScript Веб Хөгжүүлэлт"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="course-price" className="block text-sm font-medium text-slate-700 mb-1.5">
              Төлбөр (₮)
            </label>
            <input
              id="course-price"
              type="number"
              min={0}
              step={10000}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="850000"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="course-duration" className="block text-sm font-medium text-slate-700 mb-1.5">
              Хугацаа
            </label>
            <input
              id="course-duration"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Жишээ: 8 долоо хоног"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="course-teacher" className="block text-sm font-medium text-slate-700 mb-1.5">
            Хариуцах багш
          </label>
          <select
            id="course-teacher"
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">Томилогдоогүй</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} — {t.specialty}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="course-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
            Тайлбар
          </label>
          <textarea
            id="course-desc"
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Сургалтын зорилго, агуулгын товч тайлбар..."
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Цуцлах
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            {editingCourse ? 'Хадгалах' : 'Сургалт үүсгэх'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
