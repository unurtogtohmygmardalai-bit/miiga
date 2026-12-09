/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Menu, Plus } from 'lucide-react';
import { Enrollment, NavSection } from './types';
import { useTrainingStore } from './store/useTrainingStore';
import { Sidebar } from './components/Sidebar';
import { EnrollmentFormModal } from './components/EnrollmentFormModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardPage } from './pages/DashboardPage';
import { CoursesPage } from './pages/CoursesPage';
import { TeachersPage } from './pages/TeachersPage';
import { StudentsPage } from './pages/StudentsPage';
import { EnrollmentsPage } from './pages/EnrollmentsPage';

const SECTION_META: Record<NavSection, { title: string; ctaLabel: string }> = {
  dashboard: { title: 'Хянах самбар', ctaLabel: 'Шинэ бүртгэл нэмэх' },
  courses: { title: 'Сургалтууд', ctaLabel: 'Шинэ сургалт нэмэх' },
  teachers: { title: 'Багш нар', ctaLabel: 'Шинэ багш нэмэх' },
  students: { title: 'Суралцагчид', ctaLabel: 'Шинэ суралцагч бүртгэх' },
  enrollments: { title: 'Бүртгэл', ctaLabel: 'Шинэ бүртгэл нэмэх' },
};

export default function App() {
  const store = useTrainingStore();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Trigger counters for page-specific "Add new" modals from the single primary header CTA
  const [newCourseTrigger, setNewCourseTrigger] = useState(0);
  const [newTeacherTrigger, setNewTeacherTrigger] = useState(0);
  const [newStudentTrigger, setNewStudentTrigger] = useState(0);

  // Global Enrollment Modal state (accessible from Dashboard, Courses detail, Students, Enrollments)
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null);
  const [defaultEnrollStudentId, setDefaultEnrollStudentId] = useState<string | undefined>();
  const [defaultEnrollCourseId, setDefaultEnrollCourseId] = useState<string | undefined>();

  // Reset confirmation
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const selectedCourse = useMemo(
    () =>
      selectedCourseId
        ? store.courses.find((c) => c.id === selectedCourseId) || null
        : null,
    [store.courses, selectedCourseId]
  );

  const openNewEnrollment = (opts?: { studentId?: string; courseId?: string }) => {
    setEditingEnrollment(null);
    setDefaultEnrollStudentId(opts?.studentId);
    setDefaultEnrollCourseId(opts?.courseId);
    setEnrollModalOpen(true);
  };

  const openEditEnrollment = (enrollment: Enrollment) => {
    setEditingEnrollment(enrollment);
    setDefaultEnrollStudentId(undefined);
    setDefaultEnrollCourseId(undefined);
    setEnrollModalOpen(true);
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'courses') {
      setSelectedCourseId(null);
    } else {
      setSelectedCourseId(null);
    }
  };

  const handleOpenCourseDetail = (courseId: string) => {
    setActiveSection('courses');
    setSelectedCourseId(courseId);
  };

  const handleHeaderPrimaryAction = () => {
    switch (activeSection) {
      case 'dashboard':
      case 'enrollments':
        openNewEnrollment();
        break;
      case 'courses':
        setNewCourseTrigger((n) => n + 1);
        break;
      case 'teachers':
        setNewTeacherTrigger((n) => n + 1);
        break;
      case 'students':
        setNewStudentTrigger((n) => n + 1);
        break;
    }
  };

  const meta = SECTION_META[activeSection];
  const showingCourseDetail = activeSection === 'courses' && Boolean(selectedCourse);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        counts={{
          courses: store.courses.length,
          teachers: store.teachers.length,
          students: store.students.length,
          enrollments: store.enrollments.length,
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestReset={() => {
          setMobileMenuOpen(false);
          setResetDialogOpen(true);
        }}
      />

      {/* Workspace Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Цэс нээх"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Байршил" className="flex items-center gap-2 min-w-0">
              {showingCourseDetail ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedCourseId(null)}
                    className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                  >
                    Сургалтууд
                  </button>
                  <span className="text-slate-300 shrink-0" aria-hidden="true">/</span>
                  <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                    {selectedCourse?.title}
                  </h1>
                </>
              ) : (
                <h1 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
                  {meta.title}
                </h1>
              )}
            </nav>
          </div>

          {!showingCourseDetail && (
            <button
              type="button"
              onClick={handleHeaderPrimaryAction}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{meta.ctaLabel}</span>
            </button>
          )}
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardPage
              teachers={store.teachers}
              courses={store.courses}
              lessons={store.lessons}
              students={store.students}
              enrollments={store.enrollments}
              onOpenNewEnrollment={() => openNewEnrollment()}
              onNavigate={handleSelectSection}
              onOpenCourseDetail={handleOpenCourseDetail}
            />
          )}

          {activeSection === 'courses' && (
            <CoursesPage
              courses={store.courses}
              teachers={store.teachers}
              lessons={store.lessons}
              students={store.students}
              enrollments={store.enrollments}
              selectedCourseId={selectedCourseId}
              onSelectCourse={setSelectedCourseId}
              onAddCourse={store.addCourse}
              onUpdateCourse={store.updateCourse}
              onDeleteCourse={store.deleteCourse}
              onAddLesson={store.addLesson}
              onUpdateLesson={store.updateLesson}
              onDeleteLesson={store.deleteLesson}
              onOpenEnrollForCourse={(courseId) => openNewEnrollment({ courseId })}
              triggerNewCourse={newCourseTrigger}
            />
          )}

          {activeSection === 'teachers' && (
            <TeachersPage
              teachers={store.teachers}
              courses={store.courses}
              onAddTeacher={store.addTeacher}
              onUpdateTeacher={store.updateTeacher}
              onDeleteTeacher={store.deleteTeacher}
              onOpenCourseDetail={handleOpenCourseDetail}
              triggerNewTeacher={newTeacherTrigger}
            />
          )}

          {activeSection === 'students' && (
            <StudentsPage
              students={store.students}
              courses={store.courses}
              enrollments={store.enrollments}
              onAddStudent={store.addStudent}
              onUpdateStudent={store.updateStudent}
              onDeleteStudent={store.deleteStudent}
              onOpenEnrollForStudent={(studentId) => openNewEnrollment({ studentId })}
              onOpenCourseDetail={handleOpenCourseDetail}
              triggerNewStudent={newStudentTrigger}
            />
          )}

          {activeSection === 'enrollments' && (
            <EnrollmentsPage
              enrollments={store.enrollments}
              students={store.students}
              courses={store.courses}
              onTogglePayment={store.updateEnrollmentPayment}
              onUpdateProgress={store.updateEnrollmentProgress}
              onEditEnrollment={openEditEnrollment}
              onDeleteEnrollment={store.deleteEnrollment}
              onOpenNewEnrollment={() => openNewEnrollment()}
              onOpenCourseDetail={handleOpenCourseDetail}
            />
          )}
        </main>
      </div>

      {/* Shared Enrollment Modal */}
      <EnrollmentFormModal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        students={store.students}
        courses={store.courses}
        existingEnrollments={store.enrollments}
        editingEnrollment={editingEnrollment}
        defaultStudentId={defaultEnrollStudentId}
        defaultCourseId={defaultEnrollCourseId}
        onSubmit={(data, editingId) => {
          if (editingId) {
            store.updateEnrollment(editingId, data);
          } else {
            store.addEnrollment(data);
          }
        }}
      />

      {/* Reset Sample Data Confirm Dialog */}
      <ConfirmDialog
        open={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        onConfirm={() => {
          store.resetDatabase();
          setSelectedCourseId(null);
        }}
        title="Жишээ өгөгдөл сэргээх"
        message="Таны оруулсан бүх өөрчлөлт устаж, анхны монгол жишээ өгөгдлүүд (5 хүснэгт) дахин ачаалагдана. Үргэлжлүүлэх үү?"
        confirmLabel="Сэргээх"
      />
    </div>
  );
}
