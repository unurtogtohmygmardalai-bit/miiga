import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { Course, Teacher } from '../types';
import { getInitials } from '../utils/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface TeachersPageProps {
  teachers: Teacher[];
  courses: Course[];
  onAddTeacher: (data: Omit<Teacher, 'id'>) => void;
  onUpdateTeacher: (id: string, data: Omit<Teacher, 'id'>) => void;
  onDeleteTeacher: (id: string) => void;
  onOpenCourseDetail: (courseId: string) => void;
  triggerNewTeacher?: number;
}

export function TeachersPage({
  teachers,
  courses,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onOpenCourseDetail,
  triggerNewTeacher = 0,
}: TeachersPageProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deletingTeacher, setDeletingTeacher] = useState<Teacher | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditingTeacher(null);
    setFullName('');
    setSpecialty('');
    setEmail('');
    setPhone('');
    setBio('');
    setError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (triggerNewTeacher > 0) openCreate();
  }, [triggerNewTeacher]);

  const openEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFullName(teacher.full_name);
    setSpecialty(teacher.specialty);
    setEmail(teacher.email);
    setPhone(teacher.phone);
    setBio(teacher.bio);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Багшийн овог нэр оруулна уу.');
      return;
    }
    if (!specialty.trim()) {
      setError('Мэргэжил оруулна уу.');
      return;
    }
    if (!email.trim()) {
      setError('Имэйл хаяг оруулна уу.');
      return;
    }
    const payload: Omit<Teacher, 'id'> = {
      full_name: fullName.trim(),
      specialty: specialty.trim(),
      email: email.trim(),
      phone: phone.trim(),
      bio: bio.trim(),
    };
    if (editingTeacher) {
      onUpdateTeacher(editingTeacher.id, payload);
    } else {
      onAddTeacher(payload);
    }
    setModalOpen(false);
  };

  const coursesByTeacher = useMemo(() => {
    const map = new Map<string, Course[]>();
    for (const c of courses) {
      if (!c.teacher_id) continue;
      const list = map.get(c.teacher_id) || [];
      list.push(c);
      map.set(c.teacher_id, list);
    }
    return map;
  }, [courses]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.full_name.toLowerCase().includes(q) ||
        t.specialty.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const assignedCountForDeleting = deletingTeacher
    ? (coursesByTeacher.get(deletingTeacher.id) || []).length
    : 0;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Нэр, мэргэжил, утсаар хайх..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center p-1 bg-slate-200/70 rounded-lg self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Карт</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Хүснэгт</span>
          </button>
        </div>
      </div>

      {filteredTeachers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Багш олдсонгүй
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Хайлтын утгаа өөрчлөх эсвэл шинэ багш нэмнэ үү.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Шинэ багш нэмэх</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTeachers.map((teacher) => {
            const assigned = coursesByTeacher.get(teacher.id) || [];
            return (
              <article
                key={teacher.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 font-semibold text-sm flex items-center justify-center shrink-0">
                        {getInitials(teacher.full_name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {teacher.full_name}
                        </h3>
                        <p className="text-xs text-indigo-600 font-medium truncate">
                          {teacher.specialty}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(teacher)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                        aria-label="Багш засах"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTeacher(teacher)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        aria-label="Багш устгах"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {teacher.bio || 'Товч танилцуулга оруулаагүй байна.'}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{teacher.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums">{teacher.phone || '—'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Хариуцсан сургалт</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {assigned.length}
                    </span>
                  </div>
                  {assigned.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {assigned.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onOpenCourseDetail(c.id)}
                          className="block w-full text-left text-xs text-slate-600 hover:text-indigo-600 truncate transition-colors"
                        >
                          · {c.title}
                        </button>
                      ))}
                    </div>
                  )}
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
                  <th className="py-3 pl-5 pr-3">Овог нэр</th>
                  <th className="py-3 px-3">Мэргэжил</th>
                  <th className="py-3 px-3">Имэйл</th>
                  <th className="py-3 px-3">Утас</th>
                  <th className="py-3 px-3 text-right">Сургалт</th>
                  <th className="py-3 pl-3 pr-5 text-right">Үйлдэл</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTeachers.map((teacher) => {
                  const assignedCount = (coursesByTeacher.get(teacher.id) || []).length;
                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(teacher.full_name)}
                          </span>
                          <span>{teacher.full_name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        {teacher.specialty}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 text-xs">
                        {teacher.email}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {teacher.phone || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {assignedCount}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(teacher)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                            aria-label="Засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTeacher(teacher)}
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

      {/* Add / Edit Teacher Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTeacher ? 'Багшийн мэдээлэл засах' : 'Шинэ багш нэмэх'}
        description="Багшийн хувийн болон мэргэжлийн мэдээллийг бөглөнө үү."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="teacher-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Овог нэр
            </label>
            <input
              id="teacher-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Жишээ: Ганболд Батбаяр"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="teacher-specialty" className="block text-sm font-medium text-slate-700 mb-1.5">
              Мэргэжил
            </label>
            <input
              id="teacher-specialty"
              type="text"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Жишээ: Веб хөгжүүлэлт"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="teacher-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Имэйл
              </label>
              <input
                id="teacher-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@medlegtuv.mn"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="teacher-phone" className="block text-sm font-medium text-slate-700 mb-1.5">
                Утас
              </label>
              <input
                id="teacher-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9911-0000"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="teacher-bio" className="block text-sm font-medium text-slate-700 mb-1.5">
              Товч танилцуулга
            </label>
            <textarea
              id="teacher-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ажлын туршлага, заадаг чиглэл..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
              {editingTeacher ? 'Хадгалах' : 'Багш нэмэх'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTeacher)}
        onClose={() => setDeletingTeacher(null)}
        onConfirm={() => {
          if (deletingTeacher) onDeleteTeacher(deletingTeacher.id);
        }}
        title="Багш устгах"
        message={
          assignedCountForDeleting > 0
            ? `"${deletingTeacher?.full_name}" багшийг устгах уу? Түүнд харьяалагдах ${assignedCountForDeleting} сургалт "Томилогдоогүй" төлөвт шилжинэ.`
            : `"${deletingTeacher?.full_name}" багшийг системээс устгах уу?`
        }
      />
    </div>
  );
}
