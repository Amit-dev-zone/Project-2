import { z } from 'zod';
import { USER_ROLES } from '../../domain/entities/User.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.enum([USER_ROLES.INSTRUCTOR, USER_ROLES.STUDENT]).default(USER_ROLES.STUDENT),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(1, 'Password is required.'),
});

/**
 * Factory creating Express controller handlers for authentication routes.
 */
export function createAuthController(authService) {
  return {
    register: async (req, res, next) => {
      try {
        const input = registerSchema.parse(req.body);
        const result = await authService.register(input);
        return res.status(201).json(result);
      } catch (err) {
        return next(err);
      }
    },

    login: async (req, res, next) => {
      try {
        const input = loginSchema.parse(req.body);
        const result = await authService.login(input);
        return res.status(200).json(result);
      } catch (err) {
        return next(err);
      }
    },

    me: async (req, res, next) => {
      try {
        const user = await authService.getCurrentUser(req.user.id);
        return res.status(200).json({ user });
      } catch (err) {
        return next(err);
      }
    },
  };
}
