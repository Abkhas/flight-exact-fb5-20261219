// The mission goals: what counts as done for a sortie, checked as it goes. Each goal has a test
// on the flight state and a state (open, done, failed), and the summary at the end reads them.
export const GOAL = { OPEN: 'open', DONE: 'done', FAILED: 'failed' };

export function createMissionGoals(mission) {
  const goals = [
    { id: 'rings', text: `Thread ${mission.rings} rings`, state: GOAL.OPEN },
    { id: 'pickup', text: 'Reach the rescuees', state: GOAL.OPEN },
    { id: 'land', text: 'Land back on the water lane', state: GOAL.OPEN },
    { id: 'alive', text: 'Bring the boat home in one piece', state: GOAL.OPEN },
  ];
  return { goals, mission };
}

export function updateGoals(goals, context) {
  const set = (id, state) => {
    const goal = goals.goals.find((g) => g.id === id);
    if (goal && goal.state === GOAL.OPEN) goal.state = state;
  };
  if (context.rings >= goals.mission.rings) set('rings', GOAL.DONE);
  if (context.atPickup) set('pickup', GOAL.DONE);
  if (context.landed) set('land', GOAL.DONE);
  if (context.wrecked) set('alive', GOAL.FAILED);
  else if (context.landed) set('alive', GOAL.DONE);
  return goals;
}

export function goalsDone(goals) {
  return goals.goals.filter((g) => g.state === GOAL.DONE).length;
}
