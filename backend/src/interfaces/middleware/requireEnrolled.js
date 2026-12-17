/**
 * Middleware factory verifying that the authenticated student is enrolled in :courseId.
 */
export function createRequireEnrolled(enrollmentService) {
  return async (req, res, next) => {
    try {
      const { courseId } = req.params;
      if (!req.user?.id || !courseId) {
        return res.status(400).json({ error: 'User and courseId are required.' });
      }

      const enrolled = await enrollmentService.isStudentEnrolled(req.user.id, courseId);
      if (!enrolled) {
        return res.status(403).json({
          error: 'Forbidden: you must be enrolled in this course to access its content.',
        });
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
