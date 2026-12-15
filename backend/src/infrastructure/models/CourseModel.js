import mongoose from 'mongoose';
import { LESSON_TYPES } from '../../domain/entities/Course.js';

const quizQuestionSchema = new mongoose.Schema(
  {
    prompt: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length >= 2,
        message: 'Each quiz question must have at least 2 options.',
      },
    },
    correctOptionIndex: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: Object.values(LESSON_TYPES),
      required: true,
    },
    order: { type: Number, required: true, min: 0 },
    videoUrl: { type: String, trim: true },
    textContent: { type: String },
    quizQuestions: { type: [quizQuestionSchema], default: [] },
  },
  { _id: true }
);

const chapterSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true, min: 0 },
    lessons: { type: [lessonSchema], default: [] },
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', trim: true },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    chapters: { type: [chapterSchema], default: [] },
    totalLessons: { type: Number, required: true, default: 0, min: 0 },
    isPublished: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
  }
);

// Keep totalLessons synchronized before saving
courseSchema.pre('save', function syncTotalLessons(next) {
  this.totalLessons = (this.chapters || []).reduce(
    (sum, chapter) => sum + (chapter.lessons?.length || 0),
    0
  );
  next();
});

courseSchema.index({ isPublished: 1, createdAt: -1 });

export const CourseModel = mongoose.model('Course', courseSchema);
