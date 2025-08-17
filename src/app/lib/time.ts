import { Debt } from "../../shared/types";

export const SIM_SPEEDS = {
  PAUSED: 0,
  '1x': 1,
  '5x': 5,
  '20x': 20,
};

const MINS_PER_DAY = 24 * 60;

/**
 * Calculates debt interest for any days that have passed between two simulation times.
 * This is a pure function that returns the new debt object and any messages.
 */
export function advanceTime(
  fromMin: number,
  toMin: number,
  updateDebt: (newDebt: Debt, newMessages: any[]) => void
) {
  const fromDay = Math.floor(fromMin / MINS_PER_DAY);
  const toDay = Math.floor(toMin / MINS_PER_DAY);

  if (toDay <= fromDay) return; // No new days have passed

  const { debt } = (window as any).ZUSTAND_STORE.getState();
  if (!debt) return;

  let newPrincipal = debt.principal;
  const dailyRate = debt.apr / 365;
  const newMessages = [];
  let lastInterestAccruedDay = debt.lastInterestAccruedDay;

  for (let day = fromDay + 1; day <= toDay; day++) {
    if (day > lastInterestAccruedDay) {
        newPrincipal *= (1 + dailyRate);
        lastInterestAccruedDay = day;
    }

    // Check for due date
    if (day === debt.dueDate) {
        // For MVP, we just send a warning. A real system would have payment logic.
        newMessages.push({
            id: `msg-due-${day}`,
            timestamp: toMin,
            type: 'lender',
            headline: `Payment Due Today!`,
            body: `A payment is due on your loan from ${debt.lender}. Failure to pay may result in penalties.`
        });
    } else if (day > debt.dueDate) {
        // Late payment penalty
        if(day === debt.dueDate + 1) { // Only send once per day
            newPrincipal *= 1.01; // 1% penalty
             newMessages.push({
                id: `msg-late-${day}`,
                timestamp: toMin,
                type: 'lender',
                headline: `PAYMENT OVERDUE`,
                body: `Your payment is late. A penalty has been applied. Contact ${debt.lender} immediately.`
            });
        }
    }
  }

  const newDebt: Debt = {
    ...debt,
    principal: newPrincipal,
    lastInterestAccruedDay,
  };

  if (newPrincipal !== debt.principal || newMessages.length > 0) {
      updateDebt(newDebt, newMessages);
  }
}

export function formatSimTime(simTime: number) {
  const day = Math.floor(simTime / MINS_PER_DAY) + 1;
  const hour = Math.floor((simTime % MINS_PER_DAY) / 60);
  const minute = simTime % 60;
  return `Day ${day}, ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
