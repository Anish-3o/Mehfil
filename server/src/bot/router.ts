import { env } from '../config/env';
import { chat } from '../features/chat';
import { gameButton, hasActiveGame, playTurn, startGame } from '../features/games';
import { t, type Language } from '../i18n/messages';
import type { UserDoc } from '../models/User';
import { matchCommand, type Command } from './commands';
import { askDelete, cancelDelete, confirmDelete } from './deleteData';
import { familyCodeText, joinFamily } from './family';
import { languageReply, menuReply } from './menu';
import { chosenLanguage, onboard, type Input } from './onboarding';
import type { Reply } from './reply';

/**
 * Decides what to do with one message (already turned into text if it was a voice note).
 * Order matters: delete and setup first, then commands, then game buttons, then a move in
 * the game being played, and finally the friendly chat.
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

  if (input.buttonId) {
    // An old button (from setup, or a finished game) is not an answer or a chat.
    return (await gameButton(user, input.buttonId, language)) ?? [menuReply(user, language)];
  }

  if (input.text?.trim()) {
    const turn = hasActiveGame(user) ? playTurn(user, input.text, language) : null;
    return (await turn) ?? chat(user, input.text, language);
  }
  return [{ text: t(language, 'unsupported') }];
}

async function runCommand(user: UserDoc, command: Command, language: Language): Promise<Reply[]> {
  switch (command.kind) {
    case 'menu':
      return [menuReply(user, language)];
    case 'kodi':
    case 'mhani':
    case 'antakshari':
    case 'ukhane':
    case 'tambola':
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
