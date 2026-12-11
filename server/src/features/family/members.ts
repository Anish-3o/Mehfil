import { User, type UserDoc } from '../../models/User';

/** Everyone else in this person's family who has finished setup (optionally one role). */
export async function familyMembers(user: UserDoc, role?: 'elder' | 'family'): Promise<UserDoc[]> {
  if (!user.familyId) return [];
  return User.find({
    familyId: user.familyId,
    step: 'done',
    _id: { $ne: user._id },
    ...(role ? { role } : {}),
  });
}

/** "आई, Ravi and Sunil" style list of names. */
export const names = (people: UserDoc[]) => people.map((p) => p.name ?? '').join(', ');
