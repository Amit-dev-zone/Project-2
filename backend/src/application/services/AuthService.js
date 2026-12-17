import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../../domain/entities/User.js';
import { AppError } from '../../domain/errors/AppError.js';

const SALT_ROUNDS = 10;

/**
 * Application service orchestrating user registration, login, and profile lookup.
 * Receives repository and JWT configuration via constructor injection.
 */
export class AuthService {
  constructor(userRepository, jwtConfig) {
    this.userRepository = userRepository;
    this.jwtSecret = jwtConfig.secret;
    this.jwtExpiresIn = jwtConfig.expiresIn;
  }

  async register({ name, email, password, role }) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const userEntity = new User({
      name,
      email: normalizedEmail,
      passwordHash,
      role,
    });

    const createdUser = await this.userRepository.create(userEntity);
    const token = this.signToken(createdUser);

    return {
      user: createdUser.toPublicJSON(),
      token,
    };
  }

  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user || !user.passwordHash) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = this.signToken(user);
    return {
      user: user.toPublicJSON(),
      token,
    };
  }

  async getCurrentUser(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user.toPublicJSON();
  }

  signToken(user) {
    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      this.jwtSecret,
      { expiresIn: this.jwtExpiresIn }
    );
  }
}
