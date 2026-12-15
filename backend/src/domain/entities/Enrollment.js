/**
 * Pure domain entity representing a student's course enrollment and immutable progress state.
 */
export class Enrollment {
  constructor({
    id = null,
    studentId,
    courseId,
    completedLessons = [],
    progressPercentage = 0,
    enrolledAt = new Date(),
    completedAt = null,
  }) {
    if (!studentId || !courseId) {
      throw new Error('Enrollment requires studentId and courseId.');
    }

    this.id = id;
    this.studentId = String(studentId);
    this.courseId = String(courseId);
    this.completedLessons = completedLessons.map((entry) => ({
      lessonId: String(entry.lessonId),
      completedAt: entry.completedAt ? new Date(entry.completedAt) : new Date(),
    }));
    this.progressPercentage = progressPercentage;
    this.enrolledAt = enrolledAt;
    this.completedAt = completedAt;
  }

  hasCompletedLesson(lessonId) {
    const target = String(lessonId);
    return this.completedLessons.some((entry) => entry.lessonId === target);
  }

  /**
   * Monotonic state transition: marks a lesson completed (never un-completes)
   * and recalculates progressPercentage.
   */
  markLessonCompleted(lessonId, totalLessons) {
    const target = String(lessonId);
    if (!this.hasCompletedLesson(target)) {
      this.completedLessons.push({
        lessonId: target,
        completedAt: new Date(),
      });
    }

    if (totalLessons > 0) {
      this.progressPercentage = Math.min(
        100,
        Math.round((this.completedLessons.length / totalLessons) * 100)
      );
    } else {
      this.progressPercentage = 0;
    }

    if (this.progressPercentage === 100 && !this.completedAt) {
      this.completedAt = new Date();
    }
  }
}
