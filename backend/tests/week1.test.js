import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Course } from '../src/domain/entities/Course.js';
import { Enrollment } from '../src/domain/entities/Enrollment.js';
import { User } from '../src/domain/entities/User.js';
import { createApp } from '../src/interfaces/app.js';

function createInMemoryRepos() {
  const users = [];
  const enrollments = [];
  const courses = [
    new Course({
      id: 'course-1',
      title: 'MERN Clean Architecture',
      description: 'Build scalable MERN apps.',
      instructorId: 'inst-1',
      isPublished: true,
      totalLessons: 2,
      chapters: [
        {
          id: 'ch-1',
          title: 'Foundations',
          order: 1,
          lessons: [
            {
              id: 'les-1',
              title: 'Intro Video',
              type: 'video',
              order: 1,
              videoUrl: 'https://secret.cdn.example.com/intro.mp4',
            },
            {
              id: 'les-2',
              title: 'Module Quiz',
              type: 'quiz',
              order: 2,
              quizQuestions: [
                {
                  id: 'q-1',
                  prompt: 'Which layer holds pure business rules?',
                  options: ['Infrastructure', 'Domain'],
                  correctOptionIndex: 1,
                },
              ],
            },
          ],
        },
      ],
    }),
  ];

  return {
    userRepository: {
      async findById(id) {
        return users.find((u) => u.id === id) || null;
      },
      async findByEmail(email) {
        return users.find((u) => u.email === email.trim().toLowerCase()) || null;
      },
      async create(userEntity) {
        const saved = new User({
          ...userEntity,
          id: `user-${users.length + 1}`,
        });
        users.push(saved);
        return saved;
      },
    },
    courseRepository: {
      async findById(id) {
        return courses.find((c) => c.id === id) || null;
      },
      async findPublished() {
        return courses.filter((c) => c.isPublished);
      },
    },
    enrollmentRepository: {
      async findByStudentAndCourse(studentId, courseId) {
        return (
          enrollments.find((e) => e.studentId === studentId && e.courseId === courseId) || null
        );
      },
      async findByStudent(studentId) {
        return enrollments.filter((e) => e.studentId === studentId);
      },
      async create(enrollmentEntity) {
        const saved = new Enrollment({
          ...enrollmentEntity,
          id: `enr-${enrollments.length + 1}`,
        });
        enrollments.push(saved);
        return saved;
      },
    },
  };
}

describe('Week 1 Integration: Auth, RBAC, Enrollment & Latency', () => {
  let server;
  let baseUrl;
  let studentToken;
  let instructorToken;

  before(async () => {
    const app = createApp(createInMemoryRepos());
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('registers student and instructor, prevents duplicate emails, and logs in', async () => {
    const stuRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Student',
        email: 'alice@example.com',
        password: 'password123',
        role: 'student',
      }),
    });
    assert.equal(stuRes.status, 201);
    const stuBody = await stuRes.json();
    assert.ok(stuBody.token);
    assert.equal(stuBody.user.role, 'student');
    studentToken = stuBody.token;

    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'password123',
        role: 'student',
      }),
    });
    assert.equal(dupRes.status, 409);

    const instRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Instructor',
        email: 'bob@example.com',
        password: 'password123',
        role: 'instructor',
      }),
    });
    assert.equal(instRes.status, 201);
    const instBody = await instRes.json();
    instructorToken = instBody.token;

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'password123',
      }),
    });
    assert.equal(loginRes.status, 200);

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.user.email, 'alice@example.com');
  });

  it('strips protected videoUrl and quiz answers from public /api/courses under 200ms', async () => {
    const start = performance.now();
    const res = await fetch(`${baseUrl}/courses`);
    const elapsedMs = performance.now() - start;

    assert.equal(res.status, 200);
    assert.ok(elapsedMs < 200, `Expected <200ms, got ${elapsedMs.toFixed(2)}ms`);

    const body = await res.json();
    assert.equal(body.courses.length, 1);
    const lessons = body.courses[0].chapters[0].lessons;
    assert.equal(lessons[0].videoUrl, undefined);
    assert.equal(lessons[1].quizQuestions, undefined);
  });

  it('enforces student role on enrollment, is idempotent, and fetches enrollments under 200ms', async () => {
    const forbiddenRes = await fetch(`${baseUrl}/courses/course-1/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${instructorToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    const enrollRes = await fetch(`${baseUrl}/courses/course-1/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(enrollRes.status, 201);
    const enrollBody = await enrollRes.json();
    assert.equal(enrollBody.alreadyEnrolled, false);

    const secondEnrollRes = await fetch(`${baseUrl}/courses/course-1/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(secondEnrollRes.status, 200);
    const secondBody = await secondEnrollRes.json();
    assert.equal(secondBody.alreadyEnrolled, true);

    const start = performance.now();
    const myRes = await fetch(`${baseUrl}/enrollments/me`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const elapsedMs = performance.now() - start;

    assert.equal(myRes.status, 200);
    assert.ok(elapsedMs < 200, `Expected <200ms, got ${elapsedMs.toFixed(2)}ms`);
    const myBody = await myRes.json();
    assert.equal(myBody.enrollments.length, 1);
  });
});
