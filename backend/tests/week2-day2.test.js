import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Course } from '../src/domain/entities/Course.js';
import { Enrollment } from '../src/domain/entities/Enrollment.js';
import { User } from '../src/domain/entities/User.js';
import { createApp } from '../src/interfaces/app.js';

function createInMemoryRepos() {
  const users = [];
  const courses = [];
  const enrollments = [];

  return {
    userRepository: {
      async findById(id) {
        return users.find((u) => u.id === id) || null;
      },
      async findByIds(ids) {
        return users.filter((u) => ids.includes(u.id));
      },
      async findByEmail(email) {
        return users.find((u) => u.email === email.trim().toLowerCase()) || null;
      },
      async create(userEntity) {
        const saved = new User({ ...userEntity, id: `user-${users.length + 1}` });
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
      async findByInstructor(instructorId) {
        return courses.filter((c) => c.instructorId === instructorId);
      },
      async create(courseData) {
        const saved = new Course({ ...courseData, id: `course-${courses.length + 1}` });
        courses.push(saved);
        return saved;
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
      async findByCourse(courseId) {
        return enrollments.filter((e) => e.courseId === courseId);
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
    seedProgress(studentId, courseId, lessonIds, totalLessons) {
      const enr = enrollments.find((e) => e.studentId === studentId && e.courseId === courseId);
      for (const lid of lessonIds) {
        enr.markLessonCompleted(lid, totalLessons);
      }
    },
  };
}

describe('Week 2 Day 2: Instructor Course List & Enrollment Analytics', () => {
  let server;
  let baseUrl;
  let repos;
  let inst1Token;
  let inst2Token;
  let stu1Token;
  let stu1Id;
  let stu2Token;
  let courseId;

  before(async () => {
    repos = createInMemoryRepos();
    const app = createApp(repos);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });

    const register = async (name, email, role) => {
      const res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: 'password123', role }),
      });
      return res.json();
    };

    inst1Token = (await register('Inst One', 'inst1@analytics.dev', 'instructor')).token;
    inst2Token = (await register('Inst Two', 'inst2@analytics.dev', 'instructor')).token;

    const stu1 = await register('Alice Student', 'alice@analytics.dev', 'student');
    stu1Token = stu1.token;
    stu1Id = stu1.user.id;

    stu2Token = (await register('Bob Student', 'bob@analytics.dev', 'student')).token;

    const courseRes = await fetch(`${baseUrl}/instructor/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${inst1Token}`,
      },
      body: JSON.stringify({
        title: 'Analytics Test Course',
        isPublished: true,
        chapters: [
          {
            title: 'Ch 1',
            order: 1,
            lessons: [
              { title: 'L1', type: 'text', order: 1, textContent: 'Lesson 1' },
              { title: 'L2', type: 'text', order: 2, textContent: 'Lesson 2' },
            ],
          },
        ],
      }),
    });
    const courseBody = await courseRes.json();
    courseId = courseBody.course.id;

    await fetch(`${baseUrl}/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    await fetch(`${baseUrl}/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${stu2Token}` },
    });

    // Alice completes 100% (2/2), Bob stays at 0%
    repos.seedProgress(stu1Id, courseId, ['l-1', 'l-2'], 2);
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('lists only the authenticated instructor courses', async () => {
    const res1 = await fetch(`${baseUrl}/instructor/courses`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.courses.length, 1);

    const res2 = await fetch(`${baseUrl}/instructor/courses`, {
      headers: { Authorization: `Bearer ${inst2Token}` },
    });
    assert.equal(res2.status, 200);
    const body2 = await res2.json();
    assert.equal(body2.courses.length, 0);
  });

  it('returns enrollment analytics for the owning instructor under 200ms', async () => {
    const start = performance.now();
    const res = await fetch(`${baseUrl}/instructor/courses/${courseId}/analytics`, {
      headers: { Authorization: `Bearer ${inst1Token}` },
    });
    const elapsedMs = performance.now() - start;

    assert.equal(res.status, 200);
    assert.ok(elapsedMs < 200, `Expected <200ms, got ${elapsedMs.toFixed(2)}ms`);

    const { analytics } = await res.json();
    assert.equal(analytics.totalEnrolled, 2);
    assert.equal(analytics.completedCount, 1);
    assert.equal(analytics.averageCompletion, 50);
    assert.equal(analytics.students.length, 2);
    assert.equal(analytics.students[0].name, 'Alice Student');
    assert.equal(analytics.students[0].progressPercentage, 100);
  });

  it('rejects non-owner instructor and student from viewing course analytics', async () => {
    const otherRes = await fetch(`${baseUrl}/instructor/courses/${courseId}/analytics`, {
      headers: { Authorization: `Bearer ${inst2Token}` },
    });
    assert.equal(otherRes.status, 403);

    const stuRes = await fetch(`${baseUrl}/instructor/courses/${courseId}/analytics`, {
      headers: { Authorization: `Bearer ${stu1Token}` },
    });
    assert.equal(stuRes.status, 403);
  });
});
