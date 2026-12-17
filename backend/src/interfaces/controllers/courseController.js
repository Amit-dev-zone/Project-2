/**
 * Factory creating Express controller handlers for public course catalog endpoints.
 */
export function createCourseController(courseService) {
  return {
    listPublished: async (_req, res, next) => {
      try {
        const courses = await courseService.listPublishedCourses();
        return res.status(200).json({ courses });
      } catch (err) {
        return next(err);
      }
    },

    getSyllabus: async (req, res, next) => {
      try {
        const course = await courseService.getPublishedCourseSyllabus(req.params.courseId);
        return res.status(200).json({ course });
      } catch (err) {
        return next(err);
      }
    },
  };
}
