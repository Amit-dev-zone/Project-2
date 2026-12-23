import { apiRequest } from './client.js';

export function listInstructorCourses() {
  return apiRequest('/instructor/courses');
}

export function createInstructorCourse(payload) {
  return apiRequest('/instructor/courses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getInstructorCourse(courseId) {
  return apiRequest(`/instructor/courses/${courseId}`);
}

export function updateInstructorCourse(courseId, payload) {
  return apiRequest(`/instructor/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function getInstructorCourseAnalytics(courseId) {
  return apiRequest(`/instructor/courses/${courseId}/analytics`);
}
