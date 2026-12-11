import { env } from '../config/env';
import { chat } from '../features/chat';
import { answerGame, hasActiveGame, revealAnswer, startGame } from '../features/games';
import { t, type Language } from '../i18n/messages';
import { GAMES, type GameKind, type UserDoc } from '../models/User';
import { matchCommand, type Command } from './commands';
import { askDelete, cancelDelete, confirmDelete } from './deleteData';
import { familyCodeText, joinFamily } from './family';
import { languageReply, menuReply } from './menu';
import { chosenLanguage, onboard, type Input } from './onboarding';
import type { Reply } from './reply';

/**
 * Decides what to do with one message (already turned into text if it was a voice note).
 * Order matters: delete and setup first, then commands, then game buttons, then a pending
 * game answer, and finally the friendly chat.
 */
export async function route(user: UserDoc, input: Input): Promise<Reply[]> {
  const language: Language = (user.language as Language | undefined) ?? env.DEFAULT_LANGUAGE;
  const command = matchCommand(input.text, input.buttonId);

  // Deleting works at any time, even in the middle of setup.
  if (command?.kind === 'delete') return askDelete(user, language);
  if (input.buttonId === 'delete:yes') return (await confirmDelete(user, language)) ?? [];
  if (input.buttonId === 'delete:no') return cancelDelete(user, language);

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

  if (command) return runCommand(user, command, language);

  if (input.buttonId === 'game:reveal') {
    return (await revealAnswer(user, language)) ?? [menuReply(user, language)];
  }
  const moreOf = input.buttonId?.startsWith('game:more:') ? input.buttonId.slice(10) : null;
  if (moreOf && (GAMES as readonly string[]).includes(moreOf)) {
    return startGame(user, moreOf as GameKind, language);
  }
  // An old button (from setup, or a finished game): its title is not an answer or a chat.
  if (input.buttonId) return [menuReply(user, language)];

  if (input.text?.trim()) {
    if (hasActiveGame(user)) return answerGame(user, input.text, language);
    return chat(user, input.text, language);
  }
  return [{ text: t(language, 'unsupported') }];
}

async function runCommand(user: UserDoc, command: Command, language: Language): Promise<Reply[]> {
  switch (command.kind) {
    case 'menu':
      return [menuReply(user, language)];
    case 'kodi':
    case 'mhani':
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
  }
}
