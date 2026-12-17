import { AppError } from '../../domain/errors/AppError.js';

/**
 * Application service for public course catalog and syllabus retrieval.
 * Never exposes protected video URLs or quiz answer keys.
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
}
