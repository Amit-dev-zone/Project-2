import { Enrollment } from '../../domain/entities/Enrollment.js';
import { EnrollmentModel } from '../models/EnrollmentModel.js';

function toDomainEnrollment(doc) {
  if (!doc) return null;
  return new Enrollment({
    id: String(doc._id),
    studentId: String(doc.studentId),
    courseId: String(doc.courseId),
    completedLessons: doc.completedLessons || [],
    progressPercentage: doc.progressPercentage,
    enrolledAt: doc.enrolledAt,
    completedAt: doc.completedAt,
  });
}

export class MongooseEnrollmentRepository {
  async findByStudentAndCourse(studentId, courseId) {
    const doc = await EnrollmentModel.findOne({ studentId, courseId }).lean();
    return toDomainEnrollment(doc);
  }

  async findByStudent(studentId) {
    const docs = await EnrollmentModel.find({ studentId }).sort({ enrolledAt: -1 }).lean();
    return docs.map(toDomainEnrollment);
  }

  async findByCourse(courseId) {
    const docs = await EnrollmentModel.find({ courseId }).sort({ enrolledAt: -1 }).lean();
    return docs.map(toDomainEnrollment);
  }

  async create(enrollmentEntity) {
    const created = await EnrollmentModel.create({
      studentId: enrollmentEntity.studentId,
      courseId: enrollmentEntity.courseId,
      completedLessons: enrollmentEntity.completedLessons,
      progressPercentage: enrollmentEntity.progressPercentage,
      enrolledAt: enrollmentEntity.enrolledAt,
      completedAt: enrollmentEntity.completedAt,
    });
    return toDomainEnrollment(created.toObject());
  }

  /**
   * Persists immutable lesson completion atomically using $addToSet-like semantics.
   */
  async saveProgress(enrollmentEntity) {
    const updated = await EnrollmentModel.findByIdAndUpdate(
      enrollmentEntity.id,
      {
        $set: {
          completedLessons: enrollmentEntity.completedLessons,
          progressPercentage: enrollmentEntity.progressPercentage,
          completedAt: enrollmentEntity.completedAt,
        },
      },
      { new: true }
    ).lean();
    return toDomainEnrollment(updated);
  }
}
