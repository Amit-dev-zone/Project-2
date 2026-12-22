import { AppError } from '../../domain/errors/AppError.js';

/**
 * Application service computing instructor course enrollment analytics.
 */
export class AnalyticsService {
  constructor(courseRepository, enrollmentRepository, userRepository) {
    this.courseRepository = courseRepository;
    this.enrollmentRepository = enrollmentRepository;
    this.userRepository = userRepository;
  }

  async getCourseAnalytics(instructorId, courseId) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new AppError('Course not found.', 404);
    }
    if (course.instructorId !== String(instructorId)) {
      throw new AppError('Forbidden: you do not own this course.', 403);
    }

    const enrollments = await this.enrollmentRepository.findByCourse(courseId);
    const studentIds = [...new Set(enrollments.map((e) => e.studentId))];
    const users = await this.userRepository.findByIds(studentIds);
    const userMap = new Map(users.map((u) => [u.id, u]));

    const totalEnrolled = enrollments.length;
    const completedCount = enrollments.filter((e) => e.progressPercentage === 100).length;
    const averageCompletion =
      totalEnrolled > 0
        ? Math.round(
            enrollments.reduce((sum, e) => sum + e.progressPercentage, 0) / totalEnrolled
          )
        : 0;

    const students = enrollments.map((enrollment) => {
      const student = userMap.get(enrollment.studentId);
      return {
        studentId: enrollment.studentId,
        name: student ? student.name : 'Unknown Student',
        email: student ? student.email : null,
        progressPercentage: enrollment.progressPercentage,
        completedLessonsCount: enrollment.completedLessons.length,
        totalLessons: course.totalLessons,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
      };
    });

    return {
      courseId: course.id,
      courseTitle: course.title,
      totalLessons: course.totalLessons,
      totalEnrolled,
      completedCount,
      averageCompletion,
      students,
    };
  }
}
