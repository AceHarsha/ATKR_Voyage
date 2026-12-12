export type CompanionMood =
  | 'sleepy'
  | 'curious'
  | 'happy'
  | 'excited'
  | 'celebrating'
  | 'encouraging';

export interface CompanionState {
  mood: CompanionMood;
  expressionLabel: string;
  message: string;
}

export function getCompanionState(
  score: number,
  missedYesterday: boolean
): CompanionState {
  if (score >= 100) {
    return {
      mood: 'celebrating',
      expressionLabel: 'Celebrating mission complete',
      message: 'Mission complete!',
    };
  }
  if (score >= 70) {
    return {
      mood: 'excited',
      expressionLabel: 'Excited and focused',
      message: 'You are almost there.',
    };
  }
  if (score >= 40) {
    return {
      mood: 'happy',
      expressionLabel: 'Happy with steady progress',
      message: 'Keep the momentum going!',
    };
  }
  if (score >= 1) {
    return {
      mood: 'curious',
      expressionLabel: 'Curious and attentive',
      message: 'One step at a time.',
    };
  }
  if (missedYesterday) {
    return {
      mood: 'encouraging',
      expressionLabel: 'Gently encouraging after a missed day',
      message: 'Yesterday slipped past—one small win today restarts your rhythm.',
    };
  }
  return {
    mood: 'sleepy',
    expressionLabel: 'Sleepy but welcoming',
    message: 'Ready for a fresh start?',
  };
}
