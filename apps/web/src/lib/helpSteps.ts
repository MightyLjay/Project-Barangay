import type { TFunction } from 'i18next';
import type { LocalHelpRequest } from './db';

export type StepState = 'done' | 'current' | 'todo';
export type HelpStep = { key: string; label: string; state: StepState; detail?: string };

/**
 * What happened to a request for help, as plain steps: saved, sent, seen, on the way, resolved
 * (or saved, sent, cancelled). Honest about delivery: "saved on this phone" is never "sent". The
 * "current" step is the one the person is waiting for.
 */
export function buildHelpSteps(
  request: LocalHelpRequest,
  t: TFunction<'translation'>,
  time: (ms: number | string) => string,
  options: { withRef?: boolean } = {},
): HelpStep[] {
  const sent = request.delivery === 'sent';
  const rank = { new: 0, acknowledged: 1, en_route: 2, resolved: 3, cancelled: -1 }[request.status];
  const state = (reached: boolean, next: boolean): StepState =>
    reached ? 'done' : next ? 'current' : 'todo';

  const steps: HelpStep[] = [
    { key: 'saved', label: t('help.step.saved'), state: 'done', detail: time(request.createdAt) },
    {
      key: 'sent',
      label:
        options.withRef && request.refCode
          ? t('help.step.sentRef', { ref: request.refCode })
          : t('help.step.sent'),
      state: state(sent, request.delivery === 'queued'),
      detail: request.sentAt ? time(request.sentAt) : undefined,
    },
  ];
  if (request.status === 'cancelled') {
    steps.push({
      key: 'cancelled',
      label: t('help.status.cancelled'),
      state: 'done',
      detail: request.resolvedAt ? time(request.resolvedAt) : undefined,
    });
    return steps;
  }
  steps.push(
    {
      key: 'acknowledged',
      label: t('help.step.acknowledged'),
      state: state(sent && rank >= 1, sent && rank === 0),
      detail: request.acknowledgedAt ? time(request.acknowledgedAt) : undefined,
    },
    {
      key: 'en_route',
      label: t('help.step.enRoute'),
      state: state(sent && rank >= 2, sent && rank === 1),
    },
    {
      key: 'resolved',
      label: t('help.step.resolved'),
      state: state(sent && rank >= 3, sent && rank === 2),
      detail: request.resolvedAt ? time(request.resolvedAt) : undefined,
    },
  );
  return steps;
}
