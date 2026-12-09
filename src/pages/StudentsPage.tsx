import React, { useState, useMemo, useEffect } from 'react';
import {
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Course, Enrollment, Student } from '../types';
import { formatDate, getInitials, todayISO } from '../utils/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface StudentsPageProps {
  students: Student[];
  courses: Course[];
  enrollments: Enrollment[];
  onAddStudent: (data: Omit<Student, 'id'>) => void;
  onUpdateStudent: (id: string, data: Omit<Student, 'id'>) => void;
  onDeleteStudent: (id: string) => void;
  onOpenEnrollForStudent: (studentId: string) => void;
  onOpenCourseDetail: (courseId: string) => void;
  triggerNewStudent?: number;
}

export function StudentsPage({
  students,
  courses,
  enrollments,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onOpenEnrollForStudent,
  onOpenCourseDetail,
  triggerNewStudent = 0,
}: StudentsPageProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [registeredDate, setRegisteredDate] = useState(todayISO());
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditingStudent(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setRegisteredDate(todayISO());
    setError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (triggerNewStudent > 0) openCreate();
  }, [triggerNewStudent]);

  const openEdit = (student: Student) => {
    setEditingStudent(student);
    setFullName(student.full_name);
    setEmail(student.email);
    setPhone(student.phone);
    setRegisteredDate(student.registered_date);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Суралцагчийн овог нэр оруулна уу.');
      return;
    }
    if (!email.trim()) {
      setError('Имэйл хаяг оруулна уу.');
      return;
    }
    if (!phone.trim()) {
      setError('Утасны дугаар оруулна уу.');
      return;
    }
    const payload: Omit<Student, 'id'> = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      registered_date: registeredDate || todayISO(),
    };
    if (editingStudent) {
      onUpdateStudent(editingStudent.id, payload);
    } else {
      onAddStudent(payload);
    }
    setModalOpen(false);
  };

  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const enrollmentsByStudent = useMemo(() => {
    const map = new Map<string, Enrollment[]>();
    for (const e of enrollments) {
      const list = map.get(e.student_id) || [];
      list.push(e);
      map.set(e.student_id, list);
    }
    return map;
  }, [enrollments]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? students
      : students.filter(
          (s) =>
            s.full_name.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            s.phone.toLowerCase().includes(q)
        );
    return [...list].sort((a, b) => b.registered_date.localeCompare(a.registered_date));
  }, [students, search]);

  return (
    <div className="space-y-5">
      {/* Search toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Овог нэр, имэйл эсвэл утсаар хайх..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          Нийт <span className="font-mono font-semibold text-slate-800">{filteredStudents.length}</span> суралцагч
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <GraduationCap className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Суралцагч олдсонгүй
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Хайлтын утгаа шалгах эсвэл шинэ суралцагч бүртгэнэ үү.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Шинэ суралцагч бүртгэх</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Овог нэр</th>
                  <th className="py-3 px-3">Имэйл</th>
                  <th className="py-3 px-3">Утас</th>
                  <th className="py-3 px-3">Бүртгүүлсэн</th>
                  <th className="py-3 px-3">Элссэн сургалт</th>
                  <th className="py-3 pl-3 pr-5 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map((student) => {
                  const studentEnrolls = enrollmentsByStudent.get(student.id) || [];
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(student.full_name)}
                          </span>
                          <span>{student.full_name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 text-xs whitespace-nowrap">
                        {student.email}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {student.phone}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDate(student.registered_date)}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums shrink-0">
                            {studentEnrolls.length} сургалт
                          </span>
                          {studentEnrolls.length > 0 && (
                            <span className="text-xs text-slate-400 truncate max-w-[200px] hidden xl:inline">
                              ·{' '}
                              {studentEnrolls.map((en, idx) => {
                                const c = courseMap.get(en.course_id);
                                if (!c) return null;
                                return (
                                  <React.Fragment key={en.id}>
                                    {idx > 0 && ', '}
                                    <button
                                      type="button"
                                      onClick={() => onOpenCourseDetail(c.id)}
                                      className="hover:text-indigo-600 transition-colors"
                                    >
                                      {c.title}
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenEnrollForStudent(student.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            title="Сургалтад элсүүлэх"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Элсүүлэх</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(student)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            aria-label="Засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingStudent(student)}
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
        )}
      </div>

      {/* Register / Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? 'Суралцагч засах' : 'Шинэ суралцагч бүртгэх'}
        description="Суралцагчийн холбоо барих мэдээллийг оруулна уу."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Овог нэр
            </label>
            <input
              id="student-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Жишээ: Энхбат Номин-Эрдэнэ"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="student-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Имэйл
              </label>
              <input
                id="student-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="student-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                Утас
              </label>
              <input
                id="student-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9900-0000"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="student-date" className="block text-sm font-medium text-slate-700 mb-1.5">
              Бүртгүүлсэн огноо
            </label>
            <input
              id="student-date"
              type="date"
              value={registeredDate}
              onChange={(e) => setRegisteredDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Цуцлах
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              {editingStudent ? 'Хадгалах' : 'Бүртгэх'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingStudent)}
        onClose={() => setDeletingStudent(null)}
        onConfirm={() => {
          if (deletingStudent) onDeleteStudent(deletingStudent.id);
        }}
        title="Суралцагч устгах"
        message={`"${deletingStudent?.full_name}" суралцагчийг устгах уу? Түүний бүх сургалтын элсэлтийн бүртгэл хамт устгагдана.`}
      />
    </div>
  );
}
