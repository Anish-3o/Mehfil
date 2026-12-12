import { env } from '../config/env';
import { requirePlan } from '../features/billing/access';
import { payButton, planCommand } from '../features/billing/subscribe';
import { medicineButton, medicineCommand } from '../features/care/medicines';
import { doctorCommand, visitButton } from '../features/care/visits';
import { yearCommand } from '../features/family/yearReview';
import { walkButton, wariCommand } from '../features/care/wari';
import { yogaButton, yogaCommand } from '../features/care/yoga';
import { takenButton, takenReply } from '../features/care/reminders';
import { autoScamCheck, scamCommand, shouldAutoCheck } from '../features/care/scam';
import { chat } from '../features/chat';
import {
  answerBirthday,
  birthdayActive,
  birthdayButton,
  birthdayCommand,
} from '../features/family/birthday';
import { leaderboard } from '../features/family/leaderboard';
import {
  answerQuestion,
  hasPendingQuestion,
  looksLikeAnswer,
  questionCommand,
} from '../features/family/question';
import { deliverRelay, messageFamily, relayActive, relayButton } from '../features/family/relay';
import { sendSos } from '../features/family/sos';
import { voteButton } from '../features/family/ukhaneVotes';
import { gameButton, hasActiveGame, playTurn, startGame } from '../features/games';
import { familyTambolaButton, tambolaCommand } from '../features/games/familyTambola';
import {
  feedbackActive,
  feedbackButton,
  feedbackQuestion,
  saveFeedbackComment,
} from '../features/pilot/feedback';
import { isAdmin, isReportRequest, reportReply } from '../features/pilot/report';
import { dedicationCommand, radioCommand } from '../features/radio/listen';
import { continueDraft, draftActive, voiceButton, voiceMenu } from '../features/voice';
import { askCommand } from '../features/voice/ask';
import { capsuleCommand } from '../features/voice/capsule';
import { treasureCommand } from '../features/voice/common';
import { startHeritage } from '../features/voice/heritage';
import { startRecipe } from '../features/voice/rasoi';
import { t, type Language } from '../i18n/messages';
import type { UserDoc } from '../models/User';
import { matchCommand, type Command } from './commands';
import { askDelete, cancelDelete, confirmDelete } from './deleteData';
import { familyCodeText, joinFamily } from './family';
import { careReply, languageReply, menuReply, moreReply, privacyReply } from './menu';
import { chosenLanguage, onboard, type Input } from './onboarding';
import type { Reply } from './reply';

/**
 * Decides what to do with one message (already turned into text if it was a voice note).
 * Order matters: delete and setup first, then SOS and other commands, then buttons, then a
 * message being passed to family, a voice feature's next message (a recording, a recipe, a
 * question for Aaji, a medicine's name), a birthday being given, a forwarded message that
 * may be a scam, a move in the game being played, an answer to
 * the family question, and finally the friendly chat.
 */
export async function route(user: UserDoc, input: Input): Promise<Reply[]> {
  const language: Language = (user.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;
  const command = matchCommand(input.text, input.buttonId);

  // SOS and deleting work at any time, even in the middle of setup (an invited parent who
  // has not said yes to the privacy note already has a family to alert).
  if (command?.kind === 'sos') return sendSos(user, language);
  if (command?.kind === 'delete') return askDelete(user, language);
  if (input.buttonId === 'delete:yes') return (await confirmDelete(user, language)) ?? [];
  if (input.buttonId === 'delete:no') return cancelDelete(user, language);
  // What we keep can be asked at any time, also before agreeing to it during setup.
  if (command?.kind === 'privacy') return [privacyReply(language)];
  // The pilot team asks for the report.
  if (isAdmin(user) && isReportRequest(input.text)) return reportReply();

  if (user.step !== 'done') {
    // "JOIN <code>" before setup is finished: remember it and use it at the end of setup.
    if (command?.kind === 'join') {
      user.pendingFamilyCode = command.code;
      await user.save();
      return onboard(user, {});
    }
    // A command while adding a parent cancels adding (setup itself was already finished).
    const addingParent = user.step === 'elder_name' || user.step === 'elder_phone';
    if (!(addingParent && command && user.role)) return onboard(user, input);
    user.step = 'done';
    user.set('draftElderName', undefined);
    await user.save();
  }

  // A language button tapped later (from the "भाषा" command).
  const newLanguage = chosenLanguage({ buttonId: input.buttonId });
  if (newLanguage) {
    user.language = newLanguage;
    await user.save();
    return [{ text: t(newLanguage, 'languageChanged') }, menuReply(user, newLanguage)];
  }

  if (command) {
    // Asking for something else cancels a family message that was about to be written,
    // a birthday that was about to be given, a feedback comment, or a voice draft.
    if (user.relay || user.pendingBirthday || user.pendingFeedback || user.draft) {
      user.set('relay', undefined);
      user.set('pendingBirthday', undefined);
      user.set('pendingFeedback', undefined);
      user.set('draft', undefined);
      await user.save();
    }
    return runCommand(user, command, language);
  }

  if (input.buttonId) {
    const id = input.buttonId;
    // Starting a family feature from an old button needs the plan too.
    if (PAID_BUTTONS.some((prefix) => id.startsWith(prefix))) {
      const gate = await requirePlan(user, language);
      if (gate) return gate;
    }
    const fromButton =
      (await relayButton(user, id, language)) ??
      (await birthdayButton(user, id, language)) ??
      (await feedbackButton(user, id, language)) ??
      (await voiceButton(user, id, language)) ??
      (await medicineButton(user, id, language)) ??
      (await takenButton(user, id, language)) ??
      (await payButton(user, id, language)) ??
      (await walkButton(user, id, language)) ??
      (await yogaButton(user, id, language)) ??
      (await visitButton(user, id, language)) ??
      (await voteButton(user, id, language)) ??
      (await familyTambolaButton(user, id, language)) ??
      (await gameButton(user, id, language));
    // An old button (from setup, or a finished game) is not an answer or a chat.
    return fromButton ?? [menuReply(user, language)];
  }

  const text = input.text?.trim() ?? '';
  if (draftActive(user) && (text || input.voice || input.photo) && !relayActive(user)) {
    return continueDraft(user, { text, voice: input.voice, photo: input.photo }, language);
  }
  if (text) {
    if (relayActive(user)) return deliverRelay(user, { text, voice: input.voice }, language);
    if (feedbackActive(user)) return saveFeedbackComment(user, text, language);
    if (birthdayActive(user)) {
      const saved = await answerBirthday(user, text, language);
      if (saved) return saved;
    }
    // A forwarded message with a link, or about money, OTPs or the police: check it for a scam.
    if (shouldAutoCheck(text, input.forwarded)) return autoScamCheck(text, language);
    const turn = hasActiveGame(user) ? playTurn(user, text, language, input.voice) : null;
    const played = await turn;
    if (played) return played;
    if (hasPendingQuestion(user) && looksLikeAnswer(text, Boolean(input.voice))) {
      return answerQuestion(user, { text, voice: input.voice }, language);
    }
    return chat(user, text, language);
  }
  return [{ text: t(language, 'unsupported') }];
}

// Family plan features (see features/billing/access.ts): commands, and buttons that start them.
const PAID_COMMANDS = new Set<Command['kind']>(['medicine', 'doctor']);
const PAID_BUTTONS = ['ft:new', 'med:add:', 'med:photo:', 'visit:rec:'];

async function runCommand(user: UserDoc, command: Command, language: Language): Promise<Reply[]> {
  if (PAID_COMMANDS.has(command.kind)) {
    const gate = await requirePlan(user, language);
    if (gate) return gate;
  }
  switch (command.kind) {
    case 'menu':
      return [menuReply(user, language)];
    case 'more':
      return [moreReply(user, language)];
    case 'message':
      return messageFamily(user, language);
    case 'points':
      return leaderboard(user, language);
    case 'question':
      return questionCommand(user, language);
    case 'birthday':
      return birthdayCommand(user, language);
    case 'feedback':
      return [feedbackQuestion(language)];
    case 'care':
      return [careReply(language)];
    case 'plan':
      return planCommand(user, language);
    case 'privacy':
      return [privacyReply(language)];
    case 'year':
      return yearCommand(user, language);
    case 'medicine':
      return medicineCommand(user, language);
    case 'doctor':
      return doctorCommand(user, language);
    case 'wari':
      return wariCommand(user, language);
    case 'yoga':
      return yogaCommand(language);
    case 'taken':
      return takenReply(user, language);
    case 'scam':
      return scamCommand(user, language);
    case 'voice':
      return [voiceMenu(user, language)];
    case 'ovi':
    case 'abhang':
      return startHeritage(user, command.kind, language);
    case 'katha':
      return startHeritage(user, 'story', language);
    case 'kavita':
      return startHeritage(user, 'poem', language);
    case 'recipe':
      return startRecipe(user, language);
    case 'ask':
      return askCommand(user, language);
    case 'capsule':
      return capsuleCommand(user, language);
    case 'treasure':
      return treasureCommand(user, language);
    case 'radio':
      return radioCommand(user, language);
    case 'farmaish':
      return dedicationCommand(user, language);
    case 'tambola':
      return tambolaCommand(user, language); // alone, or with the family
    case 'kodi':
    case 'mhani':
    case 'antakshari':
    case 'ukhane':
      return startGame(user, command.kind, language);
    case 'family':
      return [{ text: await familyCodeText(user, language) }];
    case 'language':
      return [languageReply()];
    case 'help':
      return [{ text: t(language, 'help') }, menuReply(user, language)];
    case 'add':
      user.step = 'elder_name';
      await user.save();
      return [{ text: t(language, 'askElderName') }];
    case 'join': {
      const result = await joinFamily(user, command.code);
      if (result === 'bad_code') return [{ text: t(language, 'badCode') }];
      if (result === 'already_in_family') return [{ text: t(language, 'alreadyInFamily') }];
      return [{ text: t(language, 'joined') }, menuReply(user, language)];
    }
    case 'delete':
      return askDelete(user, language);
    case 'sos':
      return sendSos(user, language); // handled earlier in route(); here for completeness
  }
}
