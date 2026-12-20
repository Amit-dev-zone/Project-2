export const LESSON_TYPES = Object.freeze({
  VIDEO: 'video',
  TEXT: 'text',
  QUIZ: 'quiz',
});

/**
 * Pure domain entity representing a course with nested chapters and lessons.
 */
export class Course {
  constructor({
    id = null,
    title,
    description = '',
    instructorId,
    chapters = [],
    totalLessons = null,
    isPublished = false,
    createdAt = new Date(),
    updatedAt = new Date(),
  }) {
    if (!title || !instructorId) {
      throw new Error('Course requires title and instructorId.');
    }

    this.id = id;
    this.title = title.trim();
    this.description = description.trim();
    this.instructorId = String(instructorId);
    this.chapters = chapters;
    this.totalLessons =
      typeof totalLessons === 'number' ? totalLessons : Course.countLessons(chapters);
    this.isPublished = Boolean(isPublished);
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static countLessons(chapters = []) {
    return chapters.reduce((sum, chapter) => sum + (chapter.lessons?.length || 0), 0);
  }

  /**
   * Returns a flat ordered list of lesson IDs for linear progression checks.
   */
  getOrderedLessonIds() {
    const sortedChapters = [...this.chapters].sort((a, b) => a.order - b.order);
    return sortedChapters.flatMap((chapter) =>
      [...(chapter.lessons || [])]
        .sort((a, b) => a.order - b.order)
        .map((lesson) => String(lesson.id))
    );
  }

  /**
   * Returns course syllabus sorted by order without protected video URLs or quiz answer keys.
   */
  toPublicSyllabus() {
    const sortedChapters = [...this.chapters].sort((a, b) => a.order - b.order);
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      instructorId: this.instructorId,
      totalLessons: this.totalLessons,
      isPublished: this.isPublished,
      chapters: sortedChapters.map((chapter) => ({
        id: chapter.id,
        title: chapter.title,
        order: chapter.order,
        lessons: [...(chapter.lessons || [])]
          .sort((a, b) => a.order - b.order)
          .map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            type: lesson.type,
            order: lesson.order,
          })),
      })),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
