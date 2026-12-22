import { z } from 'zod';
import { LESSON_TYPES } from '../../domain/entities/Course.js';

const quizQuestionSchema = z
  .object({
    prompt: z.string().trim().min(3, 'Question prompt must be at least 3 characters.'),
    options: z
      .array(z.string().trim().min(1, 'Option text cannot be empty.'))
      .min(2, 'Each question must have at least 2 options.'),
    correctOptionIndex: z.number().int().min(0),
  })
  .superRefine((q, ctx) => {
    if (q.correctOptionIndex >= q.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctOptionIndex'],
        message: 'correctOptionIndex must refer to a valid option index.',
      });
    }
  });

const lessonSchema = z
  .object({
    title: z.string().trim().min(2, 'Lesson title must be at least 2 characters.'),
    type: z.enum([LESSON_TYPES.VIDEO, LESSON_TYPES.TEXT, LESSON_TYPES.QUIZ]),
    order: z.number().int().min(0),
    videoUrl: z.string().trim().url('videoUrl must be a valid URL.').optional(),
    textContent: z.string().trim().min(1).optional(),
    quizQuestions: z.array(quizQuestionSchema).optional(),
  })
  .superRefine((lesson, ctx) => {
    if (lesson.type === LESSON_TYPES.VIDEO && !lesson.videoUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['videoUrl'],
        message: 'videoUrl is required for video lessons.',
      });
    }
    if (lesson.type === LESSON_TYPES.TEXT && !lesson.textContent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['textContent'],
        message: 'textContent is required for text lessons.',
      });
    }
    if (
      lesson.type === LESSON_TYPES.QUIZ &&
      (!lesson.quizQuestions || lesson.quizQuestions.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quizQuestions'],
        message: 'At least one quiz question is required for quiz lessons.',
      });
    }
  });

const chapterSchema = z.object({
  title: z.string().trim().min(2, 'Chapter title must be at least 2 characters.'),
  order: z.number().int().min(0),
  lessons: z.array(lessonSchema).default([]),
});

const createCourseSchema = z.object({
  title: z.string().trim().min(3, 'Course title must be at least 3 characters.').max(180),
  description: z.string().trim().default(''),
  chapters: z.array(chapterSchema).default([]),
  isPublished: z.boolean().default(false),
});

const updateCourseSchema = createCourseSchema.partial();

/**
 * Factory creating Express controller handlers for instructor curriculum management and analytics.
 */
export function createInstructorCourseController(courseService, analyticsService) {
  return {
    listCourses: async (req, res, next) => {
      try {
        const courses = await courseService.listInstructorCourses(req.user.id);
        return res.status(200).json({ courses });
      } catch (err) {
        return next(err);
      }
    },

    createCourse: async (req, res, next) => {
      try {
        const input = createCourseSchema.parse(req.body);
        const course = await courseService.createCourse(req.user.id, input);
        return res.status(201).json({ course });
      } catch (err) {
        return next(err);
      }
    },

    getCourseById: async (req, res, next) => {
      try {
        const course = await courseService.getInstructorCourseById(req.user.id, req.params.id);
        return res.status(200).json({ course });
      } catch (err) {
        return next(err);
      }
    },

    updateCourse: async (req, res, next) => {
      try {
        const input = updateCourseSchema.parse(req.body);
        const course = await courseService.updateCourse(req.user.id, req.params.id, input);
        return res.status(200).json({ course });
      } catch (err) {
        return next(err);
      }
    },

    getAnalytics: async (req, res, next) => {
      try {
        const analytics = await analyticsService.getCourseAnalytics(req.user.id, req.params.id);
        return res.status(200).json({ analytics });
      } catch (err) {
        return next(err);
      }
    },
  };
}
