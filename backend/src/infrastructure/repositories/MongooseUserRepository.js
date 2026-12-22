import { User } from '../../domain/entities/User.js';
import { UserModel } from '../models/UserModel.js';

function toDomainUser(doc) {
  if (!doc) return null;
  return new User({
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
    createdAt: doc.createdAt,
  });
}

export class MongooseUserRepository {
  async findById(id) {
    const doc = await UserModel.findById(id).lean();
    return toDomainUser(doc);
  }

  async findByIds(ids) {
    if (!ids || ids.length === 0) return [];
    const docs = await UserModel.find({ _id: { $in: ids } })
      .select('name email role createdAt')
      .lean();
    return docs.map(toDomainUser);
  }

  async findByEmail(email) {
    const doc = await UserModel.findOne({ email: email.trim().toLowerCase() }).lean();
    return toDomainUser(doc);
  }

  async create(userEntity) {
    const created = await UserModel.create({
      name: userEntity.name,
      email: userEntity.email,
      passwordHash: userEntity.passwordHash,
      role: userEntity.role,
    });
    return toDomainUser(created.toObject());
  }
}
