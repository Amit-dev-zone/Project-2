import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { Course } from '../src/domain/entities/Course.js';
import { User } from '../src/domain/entities/User.js';
import { createApp } from '../src/interfaces/app.js';

function createInMemoryRepos() {
  const users = [];
  const courses = [];

  return {
    userRepository: {
      async findById(id) {
        return users.find((u) => u.id === id) || null;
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
      async create(courseData) {
        const saved = new Course({ ...courseData, id: `course-${courses.length + 1}` });
        courses.push(saved);
        return saved;
      },
      async updateById(id, updates) {
        const idx = courses.findIndex((c) => c.id === id);
        if (idx === -1) return null;
        const current = courses[idx];
        const updated = new Course({
          ...current,
          ...updates,
          id: current.id,
          updatedAt: new Date(),
        });
        courses[idx] = updated;
        return updated;
      },
    },
    enrollmentRepository: {
      async findByStudentAndCourse() {
        return null;
      },
      async findByStudent() {
        return [];
      },
    },
  };
}

describe('Week 2 Day 1: Nested Course Creation, Validation & Ownership', () => {
  let server;
  let baseUrl;
  let instructor1Token;
  let instructor2Token;
  let studentToken;
  let createdCourseId;

  before(async () => {
    const app = createApp(createInMemoryRepos());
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
      const body = await res.json();
      return body.token;
    };

    instructor1Token = await register('Inst One', 'inst1@example.com', 'instructor');
    instructor2Token = await register('Inst Two', 'inst2@example.com', 'instructor');
    studentToken = await register('Student One', 'stu1@example.com', 'student');
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('rejects student access to instructor course creation with 403', async () => {
    const res = await fetch(`${baseUrl}/instructor/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ title: 'Unauthorized Course' }),
    });
    assert.equal(res.status, 403);
  });

  it('validates deeply nested lesson payloads (rejects video without videoUrl and bad quiz index)', async () => {
    const badVideoRes = await fetch(`${baseUrl}/instructor/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructor1Token}`,
      },
      body: JSON.stringify({
        title: 'Broken Video Course',
        chapters: [
          {
            title: 'Ch 1',
            order: 1,
            lessons: [{ title: 'Missing URL', type: 'video', order: 1 }],
          },
        ],
      }),
    });
    assert.equal(badVideoRes.status, 400);

    const badQuizRes = await fetch(`${baseUrl}/instructor/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructor1Token}`,
      },
      body: JSON.stringify({
        title: 'Broken Quiz Course',
        chapters: [
          {
            title: 'Ch 1',
            order: 1,
            lessons: [
              {
                title: 'Bad Quiz',
                type: 'quiz',
                order: 1,
                quizQuestions: [
                  { prompt: 'Pick one?', options: ['A', 'B'], correctOptionIndex: 5 },
                ],
              },
            ],
          },
        ],
      }),
    });
    assert.equal(badQuizRes.status, 400);
  });

  it('creates a nested course and computes totalLessons automatically', async () => {
    const res = await fetch(`${baseUrl}/instructor/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructor1Token}`,
      },
      body: JSON.stringify({
        title: 'Fullstack LMS Engineering',
        description: 'Deeply nested curriculum',
        isPublished: true,
        chapters: [
          {
            title: 'Chapter 1',
            order: 1,
            lessons: [
              {
                title: 'Welcome Video',
                type: 'video',
                order: 1,
                videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
              },
              {
                title: 'Architecture Notes',
                type: 'text',
                order: 2,
                textContent: 'Keep dependencies pointing inward.',
              },
            ],
          },
          {
            title: 'Chapter 2',
            order: 2,
            lessons: [
              {
                title: 'Final Quiz',
                type: 'quiz',
                order: 1,
                quizQuestions: [
                  { prompt: 'What is Clean Architecture?', options: ['Layered', 'Monolith'], correctOptionIndex: 0 },
                ],
              },
            ],
          },
        ],
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.course.totalLessons, 3);
    assert.equal(body.course.chapters.length, 2);
    createdCourseId = body.course.id;
  });

  it('enforces ownership on GET and PUT /api/instructor/courses/:id', async () => {
    const otherGetRes = await fetch(`${baseUrl}/instructor/courses/${createdCourseId}`, {
      headers: { Authorization: `Bearer ${instructor2Token}` },
    });
    assert.equal(otherGetRes.status, 403);

    const otherPutRes = await fetch(`${baseUrl}/instructor/courses/${createdCourseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructor2Token}`,
      },
      body: JSON.stringify({ title: 'Hijacked Title' }),
    });
    assert.equal(otherPutRes.status, 403);

    const ownerPutRes = await fetch(`${baseUrl}/instructor/courses/${createdCourseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${instructor1Token}`,
      },
      body: JSON.stringify({
        title: 'Fullstack LMS Engineering v2',
        chapters: [
          {
            title: 'Chapter 1',
            order: 1,
            lessons: [
              {
                title: 'Only Lesson',
                type: 'text',
                order: 1,
                textContent: 'Updated content',
              },
            ],
          },
        ],
      }),
    });
    assert.equal(ownerPutRes.status, 200);
    const updatedBody = await ownerPutRes.json();
    assert.equal(updatedBody.course.title, 'Fullstack LMS Engineering v2');
    assert.equal(updatedBody.course.totalLessons, 1);
  });
});
