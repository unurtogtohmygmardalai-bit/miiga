import { useState, useEffect, useCallback } from 'react';
import {
  Course,
  Enrollment,
  Lesson,
  PaymentStatus,
  Student,
  Teacher,
  TrainingDatabase,
} from '../types';
import { SEED_DATABASE } from '../data/seedData';
import { generateId } from '../utils/format';

const STORAGE_KEY = 'medleg_tuv_db_v1';

function loadInitialDatabase(): TrainingDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_DATABASE;
    const parsed = JSON.parse(raw) as Partial<TrainingDatabase>;
    if (
      Array.isArray(parsed.teachers) &&
      Array.isArray(parsed.courses) &&
      Array.isArray(parsed.lessons) &&
      Array.isArray(parsed.students) &&
      Array.isArray(parsed.enrollments)
    ) {
      return parsed as TrainingDatabase;
    }
    return SEED_DATABASE;
  } catch {
    return SEED_DATABASE;
  }
}

export function useTrainingStore() {
  const [db, setDb] = useState<TrainingDatabase>(loadInitialDatabase);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [db]);

  // Teachers CRUD
  const addTeacher = useCallback((input: Omit<Teacher, 'id'>) => {
    const created: Teacher = { ...input, id: generateId('t') };
    setDb((prev) => ({ ...prev, teachers: [created, ...prev.teachers] }));
    return created;
  }, []);

  const updateTeacher = useCallback((id: string, input: Omit<Teacher, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...input, id } : t)),
    }));
  }, []);

  const deleteTeacher = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== id),
      courses: prev.courses.map((c) => (c.teacher_id === id ? { ...c, teacher_id: '' } : c)),
    }));
  }, []);

  // Courses CRUD
  const addCourse = useCallback((input: Omit<Course, 'id'>) => {
    const created: Course = { ...input, id: generateId('c') };
    setDb((prev) => ({ ...prev, courses: [created, ...prev.courses] }));
    return created;
  }, []);

  const updateCourse = useCallback((id: string, input: Omit<Course, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === id ? { ...input, id } : c)),
    }));
  }, []);

  const deleteCourse = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== id),
      lessons: prev.lessons.filter((l) => l.course_id !== id),
      enrollments: prev.enrollments.filter((e) => e.course_id !== id),
    }));
  }, []);

  // Lessons CRUD
  const addLesson = useCallback((input: Omit<Lesson, 'id'>) => {
    const created: Lesson = { ...input, id: generateId('l') };
    setDb((prev) => ({ ...prev, lessons: [...prev.lessons, created] }));
    return created;
  }, []);

  const updateLesson = useCallback((id: string, input: Omit<Lesson, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) => (l.id === id ? { ...input, id } : l)),
    }));
  }, []);

  const deleteLesson = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      lessons: prev.lessons.filter((l) => l.id !== id),
    }));
  }, []);

  // Students CRUD
  const addStudent = useCallback((input: Omit<Student, 'id'>) => {
    const created: Student = { ...input, id: generateId('s') };
    setDb((prev) => ({ ...prev, students: [created, ...prev.students] }));
    return created;
  }, []);

  const updateStudent = useCallback((id: string, input: Omit<Student, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === id ? { ...input, id } : s)),
    }));
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      enrollments: prev.enrollments.filter((e) => e.student_id !== id),
    }));
  }, []);

  // Enrollments CRUD
  const addEnrollment = useCallback((input: Omit<Enrollment, 'id'>) => {
    const created: Enrollment = {
      ...input,
      id: generateId('e'),
      progress_percent: Math.max(0, Math.min(100, Math.round(input.progress_percent))),
    };
    setDb((prev) => ({ ...prev, enrollments: [created, ...prev.enrollments] }));
    return created;
  }, []);

  const updateEnrollment = useCallback((id: string, input: Omit<Enrollment, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((e) =>
        e.id === id
          ? {
              ...input,
              id,
              progress_percent: Math.max(0, Math.min(100, Math.round(input.progress_percent))),
            }
          : e
      ),
    }));
  }, []);

  const updateEnrollmentPayment = useCallback((id: string, payment_status: PaymentStatus) => {
    setDb((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((e) =>
        e.id === id ? { ...e, payment_status } : e
      ),
    }));
  }, []);

  const updateEnrollmentProgress = useCallback((id: string, progress_percent: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress_percent)));
    setDb((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((e) =>
        e.id === id ? { ...e, progress_percent: clamped } : e
      ),
    }));
  }, []);

  const deleteEnrollment = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      enrollments: prev.enrollments.filter((e) => e.id !== id),
    }));
  }, []);

  const resetDatabase = useCallback(() => {
    setDb(SEED_DATABASE);
  }, []);

  return {
    ...db,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addCourse,
    updateCourse,
    deleteCourse,
    addLesson,
    updateLesson,
    deleteLesson,
    addStudent,
    updateStudent,
    deleteStudent,
    addEnrollment,
    updateEnrollment,
    updateEnrollmentPayment,
    updateEnrollmentProgress,
    deleteEnrollment,
    resetDatabase,
  };
}
