export const USER_ROLES = Object.freeze({
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
});

/**
 * Pure domain entity representing a platform user (Instructor or Student).
 */
export class User {
  constructor({ id = null, name, email, passwordHash = null, role, createdAt = new Date() }) {
    if (!name || !email) {
      throw new Error('User requires name and email.');
    }
    if (!Object.values(USER_ROLES).includes(role)) {
      throw new Error(`Invalid user role: ${role}`);
    }

    this.id = id;
    this.name = name.trim();
    this.email = email.trim().toLowerCase();
    this.passwordHash = passwordHash;
    this.role = role;
    this.createdAt = createdAt;
  }

  isInstructor() {
    return this.role === USER_ROLES.INSTRUCTOR;
  }

  toPublicJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      role: this.role,
      createdAt: this.createdAt,
    };
  }
}
