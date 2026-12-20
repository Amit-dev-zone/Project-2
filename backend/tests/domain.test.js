import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Course } from '../src/domain/entities/Course.js';
import { Enrollment } from '../src/domain/entities/Enrollment.js';
import { USER_ROLES, User } from '../src/domain/entities/User.js';

describe('Domain Entities: User, Course, Enrollment', () => {
  it('User normalizes email, validates role, and omits passwordHash in toPublicJSON()', () => {
    const user = new User({
      id: 'u-1',
      name: '  Alice  ',
      email: '  ALICE@Example.COM ',
      passwordHash: 'hashed-secret',
      role: USER_ROLES.INSTRUCTOR,
    });

    assert.equal(user.name, 'Alice');
    assert.equal(user.email, 'alice@example.com');
    assert.equal(user.isInstructor(), true);

    const json = user.toPublicJSON();
    assert.equal(json.passwordHash, undefined);
    assert.equal(json.email, 'alice@example.com');

    assert.throws(
      () =>
        new User({
          name: 'Bad Role',
          email: 'bad@example.com',
          role: 'admin',
        }),
      /Invalid user role/
    );
  });

  it('Course counts lessons, orders lesson IDs, and strips protected media in toPublicSyllabus()', () => {
    const course = new Course({
      id: 'c-1',
      title: 'Clean Architecture',
      instructorId: 'u-1',
      isPublished: true,
      chapters: [
        {
          id: 'ch-2',
          title: 'Second Chapter',
          order: 2,
          lessons: [
            {
              id: 'l-3',
              title: 'Quiz',
              type: 'quiz',
              order: 1,
              quizQuestions: [{ prompt: 'Q1', options: ['A', 'B'], correctOptionIndex: 0 }],
            },
          ],
        },
        {
          id: 'ch-1',
          title: 'First Chapter',
          order: 1,
          lessons: [
            {
              id: 'l-2',
              title: 'Reading',
              type: 'text',
              order: 2,
              textContent: 'Secret text',
            },
            {
              id: 'l-1',
              title: 'Video',
              type: 'video',
              order: 1,
              videoUrl: 'https://cdn.example.com/private.mp4',
            },
          ],
        },
      ],
    });

    assert.equal(course.totalLessons, 3);
    assert.deepEqual(course.getOrderedLessonIds(), ['l-1', 'l-2', 'l-3']);

    const syllabus = course.toPublicSyllabus();
    assert.equal(syllabus.chapters[0].lessons[0].videoUrl, undefined);
    assert.equal(syllabus.chapters[0].lessons[1].textContent, undefined);
    assert.equal(syllabus.chapters[1].lessons[0].quizQuestions, undefined);
  });

  it('Enrollment enforces monotonic lesson completion and sets completedAt at 100%', () => {
    const enrollment = new Enrollment({
      id: 'e-1',
      studentId: 's-1',
      courseId: 'c-1',
    });

    assert.equal(enrollment.progressPercentage, 0);
    assert.equal(enrollment.completedAt, null);

    enrollment.markLessonCompleted('l-1', 2);
    assert.equal(enrollment.hasCompletedLesson('l-1'), true);
    assert.equal(enrollment.progressPercentage, 50);
    assert.equal(enrollment.completedAt, null);

    // Re-completing same lesson is idempotent
    enrollment.markLessonCompleted('l-1', 2);
    assert.equal(enrollment.completedLessons.length, 1);
    assert.equal(enrollment.progressPercentage, 50);

    // Completing final lesson hits 100% and sets completedAt
    enrollment.markLessonCompleted('l-2', 2);
    assert.equal(enrollment.progressPercentage, 100);
    assert.ok(enrollment.completedAt instanceof Date);
  });
});
