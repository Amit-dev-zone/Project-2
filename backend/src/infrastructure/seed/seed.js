import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../../config/db.js';
import { LESSON_TYPES } from '../../domain/entities/Course.js';
import { USER_ROLES } from '../../domain/entities/User.js';
import { CourseModel } from '../models/CourseModel.js';
import { EnrollmentModel } from '../models/EnrollmentModel.js';
import { UserModel } from '../models/UserModel.js';

const SALT_ROUNDS = 10;

async function upsertUser({ name, email, password, role }) {
  const existing = await UserModel.findOne({ email });
  if (existing) {
    return existing;
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  return UserModel.create({ name, email, passwordHash, role });
}

async function upsertCourse({ title, description, instructorId, chapters, isPublished }) {
  const existing = await CourseModel.findOne({ title, instructorId });
  if (existing) {
    return existing;
  }
  return CourseModel.create({
    title,
    description,
    instructorId,
    chapters,
    isPublished,
  });
}

async function upsertEnrollment({ studentId, courseId }) {
  const existing = await EnrollmentModel.findOne({ studentId, courseId });
  if (existing) {
    return existing;
  }
  return EnrollmentModel.create({
    studentId,
    courseId,
    completedLessons: [],
    progressPercentage: 0,
  });
}

export async function seedDatabase() {
  await connectDatabase();

  try {
    const instructor = await upsertUser({
      name: 'Demo Instructor',
      email: 'instructor@axlero.dev',
      password: 'password123',
      role: USER_ROLES.INSTRUCTOR,
    });

    const student = await upsertUser({
      name: 'Demo Student',
      email: 'student@axlero.dev',
      password: 'password123',
      role: USER_ROLES.STUDENT,
    });

    const course1 = await upsertCourse({
      title: 'MERN Clean Architecture & EdTech Systems',
      description:
        'Master Clean Architecture, MongoDB indexing, and scalable React interfaces.',
      instructorId: instructor._id,
      isPublished: true,
      chapters: [
        {
          title: 'Chapter 1: Clean Architecture Foundations',
          order: 1,
          lessons: [
            {
              title: 'The Dependency Rule Explained',
              type: LESSON_TYPES.VIDEO,
              order: 1,
              videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            },
            {
              title: 'Domain Entities vs Mongoose Models',
              type: LESSON_TYPES.TEXT,
              order: 2,
              textContent:
                'Domain entities encapsulate pure business rules and never import database drivers directly.',
            },
            {
              title: 'Chapter 1 Knowledge Check',
              type: LESSON_TYPES.QUIZ,
              order: 3,
              quizQuestions: [
                {
                  prompt: 'Which direction should source code dependencies point?',
                  options: ['Outward toward Express', 'Inward toward Domain Entities'],
                  correctOptionIndex: 1,
                },
                {
                  prompt: 'Where do Mongoose repository implementations live?',
                  options: ['src/infrastructure/repositories', 'src/domain/entities'],
                  correctOptionIndex: 0,
                },
              ],
            },
          ],
        },
        {
          title: 'Chapter 2: Sub-200ms MongoDB Queries',
          order: 2,
          lessons: [
            {
              title: 'Compound Indexes & Lean Projections',
              type: LESSON_TYPES.TEXT,
              order: 1,
              textContent:
                'Use compound indexes like { studentId: 1, courseId: 1 } and .lean() for fast reads.',
            },
          ],
        },
      ],
    });

    await upsertCourse({
      title: 'React Hooks & State Management',
      description: 'Build predictable, modular React UIs using functional components and hooks.',
      instructorId: instructor._id,
      isPublished: true,
      chapters: [
        {
          title: 'Chapter 1: Context & Reducers',
          order: 1,
          lessons: [
            {
              title: 'Designing AuthContext cleanly',
              type: LESSON_TYPES.VIDEO,
              order: 1,
              videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            },
            {
              title: 'Avoiding Prop Drilling',
              type: LESSON_TYPES.TEXT,
              order: 2,
              textContent: 'Keep context focused and colocate state near where it is used.',
            },
          ],
        },
      ],
    });

    await upsertEnrollment({
      studentId: student._id,
      courseId: course1._id,
    });

    console.log('Seed completed successfully:');
    console.log('  Instructor: instructor@axlero.dev / password123');
    console.log('  Student:    student@axlero.dev / password123');
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
