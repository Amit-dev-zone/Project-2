import { Enrollment } from '../../domain/entities/Enrollment.js';
import { AppError } from '../../domain/errors/AppError.js';

/**
 * Application service orchestrating student course enrollments and access checks.
 */
export class EnrollmentService {
  constructor(enrollmentRepository, courseRepository) {
    this.enrollmentRepository = enrollmentRepository;
    this.courseRepository = courseRepository;
  }

  /**
   * Idempotently enrolls a student into a published course.
   */
  async enrollStudent(studentId, courseId) {
    const course = await this.courseRepository.findById(courseId);
    if (!course || !course.isPublished) {
      throw new AppError('Course not found or not available for enrollment.', 404);
    }

    const existing = await this.enrollmentRepository.findByStudentAndCourse(studentId, courseId);
    if (existing) {
      return { enrollment: existing, alreadyEnrolled: true };
    }

    const enrollmentEntity = new Enrollment({ studentId, courseId });
    const created = await this.enrollmentRepository.create(enrollmentEntity);
    return { enrollment: created, alreadyEnrolled: false };
  }

  async getMyEnrollments(studentId) {
    return this.enrollmentRepository.findByStudent(studentId);
  }

  async isStudentEnrolled(studentId, courseId) {
    const enrollment = await this.enrollmentRepository.findByStudentAndCourse(studentId, courseId);
    return Boolean(enrollment);
  }
}
