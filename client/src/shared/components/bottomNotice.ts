let noticeCounter = 0;

export interface BottomNoticeState {
  id: number;
  tone: 'success' | 'info';
  title: string;
  message: string;
  actionLabel?: string;
  actionRoute?: string;
}

export function createBottomNotice(input: Omit<BottomNoticeState, 'id'>): BottomNoticeState {
  noticeCounter += 1;
  return { id: noticeCounter, ...input };
}
