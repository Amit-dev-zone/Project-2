import { Course } from '../../domain/entities/Course.js';
import { AppError } from '../../domain/errors/AppError.js';

/**
 * Application service for course catalog, syllabus retrieval, and instructor curriculum management.
 */
export class CourseService {
  constructor(courseRepository) {
    this.courseRepository = courseRepository;
  }

  async listPublishedCourses() {
    const courses = await this.courseRepository.findPublished();
    return courses.map((course) => course.toPublicSyllabus());
  }

  async getPublishedCourseSyllabus(courseId) {
    const course = await this.courseRepository.findById(courseId);
    if (!course || !course.isPublished) {
      throw new AppError('Course not found.', 404);
    }
    return course.toPublicSyllabus();
  }

  /**
   * Creates a new course with nested chapters and lessons for an instructor.
   */
  async createCourse(instructorId, payload) {
    const chapters = payload.chapters || [];
    const totalLessons = Course.countLessons(chapters);

    return this.courseRepository.create({
      title: payload.title,
      description: payload.description || '',
      instructorId: String(instructorId),
      chapters,
      totalLessons,
      isPublished: Boolean(payload.isPublished),
    });
  }

  /**
   * Lists all courses (draft and published) created by an instructor.
   */
  async listInstructorCourses(instructorId) {
    return this.courseRepository.findByInstructor(String(instructorId));
  }

  /**
   * Returns full course details (including media URLs and quiz keys) for the owning instructor.
   */
  async getInstructorCourseById(instructorId, courseId) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new AppError('Course not found.', 404);
    }
    if (course.instructorId !== String(instructorId)) {
      throw new AppError('Forbidden: you do not own this course.', 403);
    }
    return course;
  }

  /**
   * Updates an existing course after verifying instructor ownership.
   */
  async updateCourse(instructorId, courseId, payload) {
    const existing = await this.courseRepository.findById(courseId);
    if (!existing) {
      throw new AppError('Course not found.', 404);
    }
    if (existing.instructorId !== String(instructorId)) {
      throw new AppError('Forbidden: you do not own this course.', 403);
    }

    const updates = { ...payload };
    if (payload.chapters !== undefined) {
      updates.totalLessons = Course.countLessons(payload.chapters);
    }

    return this.courseRepository.updateById(courseId, updates);
  }
}
