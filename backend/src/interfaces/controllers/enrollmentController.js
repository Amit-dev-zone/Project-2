/**
 * Factory creating Express controller handlers for student enrollment endpoints.
 */
export function createEnrollmentController(enrollmentService) {
  return {
    enroll: async (req, res, next) => {
      try {
        const { enrollment, alreadyEnrolled } = await enrollmentService.enrollStudent(
          req.user.id,
          req.params.courseId
        );
        return res.status(alreadyEnrolled ? 200 : 201).json({
          enrollment,
          alreadyEnrolled,
        });
      } catch (err) {
        return next(err);
      }
    },

    getMyEnrollments: async (req, res, next) => {
      try {
        const enrollments = await enrollmentService.getMyEnrollments(req.user.id);
        return res.status(200).json({ enrollments });
      } catch (err) {
        return next(err);
      }
    },
  };
}
