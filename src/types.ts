export type PaymentStatus = 'Төлөгдсөн' | 'Хүлээгдэж буй';

export type NavSection = 'dashboard' | 'courses' | 'teachers' | 'students' | 'enrollments';

export interface Teacher {
  id: string;
  full_name: string;
  specialty: string;
  email: string;
  phone: string;
  bio: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: string;
  teacher_id: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  lesson_number: number;
  title: string;
  duration_minutes: number;
  materials_url: string;
}

export interface Student {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  registered_date: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  enrolled_date: string;
  payment_status: PaymentStatus;
  progress_percent: number;
}

export interface TrainingDatabase {
  teachers: Teacher[];
  courses: Course[];
  lessons: Lesson[];
  students: Student[];
  enrollments: Enrollment[];
}
