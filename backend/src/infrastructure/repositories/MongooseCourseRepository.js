import { Course } from '../../domain/entities/Course.js';
import { CourseModel } from '../models/CourseModel.js';

function toDomainCourse(doc) {
  if (!doc) return null;
  return new Course({
    id: String(doc._id),
    title: doc.title,
    description: doc.description,
    instructorId: String(doc.instructorId),
    chapters: (doc.chapters || []).map((ch) => ({
      id: String(ch._id),
      title: ch.title,
      order: ch.order,
      lessons: (ch.lessons || []).map((lesson) => ({
        id: String(lesson._id),
        title: lesson.title,
        type: lesson.type,
        order: lesson.order,
        videoUrl: lesson.videoUrl,
        textContent: lesson.textContent,
        quizQuestions: (lesson.quizQuestions || []).map((q) => ({
          id: String(q._id),
          prompt: q.prompt,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
        })),
      })),
    })),
    totalLessons: doc.totalLessons,
    isPublished: doc.isPublished,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  });
}

export class MongooseCourseRepository {
  async findById(id) {
    const doc = await CourseModel.findById(id).lean();
    return toDomainCourse(doc);
  }

  async findPublished() {
    const docs = await CourseModel.find({ isPublished: true })
      .select('title description instructorId totalLessons isPublished chapters createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();
    return docs.map(toDomainCourse);
  }

  async findByInstructor(instructorId) {
    const docs = await CourseModel.find({ instructorId })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map(toDomainCourse);
  }

  async create(courseData) {
    const created = await CourseModel.create(courseData);
    return toDomainCourse(created.toObject());
  }

  async updateById(id, courseData) {
    const doc = await CourseModel.findById(id);
    if (!doc) return null;

    Object.assign(doc, courseData);
    const saved = await doc.save();
    return toDomainCourse(saved.toObject());
  }
}
