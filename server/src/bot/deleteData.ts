import { t, type Language } from '../i18n/messages';
import { ChatTurn } from '../models/ChatTurn';
import { Family } from '../models/Family';
import { GameResult } from '../models/GameResult';
import { MoodNote } from '../models/MoodNote';
import { Alert } from '../models/Alert';
import { Capsule } from '../models/Capsule';
import { Dedication } from '../models/Dedication';
import { DoseLog } from '../models/DoseLog';
import { Exercise } from '../models/Exercise';
import { Medicine } from '../models/Medicine';
import { Payment } from '../models/Payment';
import { Visit } from '../models/Visit';
import { RadioShow } from '../models/RadioShow';
import { Keepsake } from '../models/Keepsake';
import { Recording } from '../models/Recording';
import { DailyActivity } from '../models/DailyActivity';
import { Feedback } from '../models/Feedback';
import { FamilyTambola } from '../models/FamilyTambola';
import { Story } from '../models/Story';
import { Ukhana } from '../models/Ukhana';
import { User, type UserDoc } from '../models/User';
import type { Reply } from './reply';

// "DELETE MY DATA" / "माहिती पुसा": erase everything about this person, after a confirmation.

// The confirmation button only works for a short while after asking.
const CONFIRM_WINDOW_MS = 10 * 60 * 1000;

export async function askDelete(user: UserDoc, language: Language): Promise<Reply[]> {
  user.deleteRequestedAt = new Date();
  await user.save();
  return [
    {
      text: t(language, 'deleteConfirm'),
      buttons: [
        { id: 'delete:yes', title: t(language, 'deleteYes') },
        { id: 'delete:no', title: t(language, 'deleteNo') },
      ],
    },
  ];
}

export async function confirmDelete(user: UserDoc, language: Language): Promise<Reply[] | null> {
  const asked = user.deleteRequestedAt?.getTime() ?? 0;
  if (Date.now() - asked > CONFIRM_WINDOW_MS) return null; // old button: ignore

  // Keepsakes they said or asked, and time capsules they sent or were to get, with the
  // recordings that belong to them.
  const keepsakes = { $or: [{ waId: user.waId }, { askedBy: user.waId }] };
  const capsules = { $or: [{ from: user.waId }, { to: user.waId }] };
  // Radio shows with their voice in them are removed too (the joined audio cannot be cut).
  const shows = { 'segments.waId': user.waId };
  // Doctor visits about them, or recorded by them.
  const visits = { $or: [{ waId: user.waId }, { recordedBy: user.waId }] };
  const recordingIds = [
    ...(await Keepsake.find(keepsakes).distinct('recordingId')),
    ...(await Capsule.find(capsules).distinct('recordingId')),
    ...(await RadioShow.find(shows).distinct('recordingId')),
    ...(await Visit.find(visits).distinct('recordingId')),
  ].filter(Boolean);
  await Promise.all([
    Keepsake.deleteMany(keepsakes),
    Capsule.deleteMany(capsules),
    RadioShow.deleteMany(shows),
    Dedication.deleteMany({ waId: user.waId }),
    // Their medicines and reminders. Medicines they added for a parent stay with the parent.
    Medicine.deleteMany({ waId: user.waId }),
    DoseLog.deleteMany({ waId: user.waId }),
    Visit.deleteMany(visits),
    Exercise.deleteMany({ waId: user.waId }),
    // Payments are kept for the accounts, but no longer say who paid.
    Payment.updateMany({ waId: user.waId }, { $set: { waId: 'deleted' } }),
    Medicine.updateMany({ addedBy: user.waId }, { $unset: { addedBy: 1 } }),
    Recording.deleteMany({ $or: [{ waId: user.waId }, { _id: { $in: recordingIds } }] }),
    Keepsake.updateMany(
      { $or: [{ hearts: user.waId }, { 'cooks.waId': user.waId }] },
      { $pull: { hearts: user.waId, cooks: { waId: user.waId } } },
    ),
    ChatTurn.deleteMany({ waId: user.waId }),
    GameResult.deleteMany({ waId: user.waId }),
    MoodNote.deleteMany({ waId: user.waId }),
    Story.deleteMany({ waId: user.waId }),
    Alert.deleteMany({ waId: user.waId }),
    Ukhana.deleteMany({ waId: user.waId }),
    DailyActivity.deleteMany({ waId: user.waId }),
    Feedback.deleteMany({ waId: user.waId }),
    // Their votes on others' ukhane, and their place in any family Tambola.
    Ukhana.updateMany({ 'votes.waId': user.waId }, { $pull: { votes: { waId: user.waId } } }),
    FamilyTambola.updateMany(
      { 'players.waId': user.waId },
      { $pull: { players: { waId: user.waId }, winners: { waId: user.waId } } },
    ),
  ]);
  await User.deleteOne({ _id: user._id });
  // Remove the family too if nobody is left in it.
  if (user.familyId && (await User.countDocuments({ familyId: user.familyId })) === 0) {
    await Family.deleteOne({ _id: user.familyId });
  }
  return [{ text: t(language, 'deleted') }];
}

export async function cancelDelete(user: UserDoc, language: Language): Promise<Reply[]> {
  user.set('deleteRequestedAt', undefined);
  await user.save();
  return [{ text: t(language, 'deleteCancelled') }];
}
