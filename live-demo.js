const { io } = require('socket.io-client');

const socket = io('http://localhost:3000/simulation', { transports: ['websocket'] });

socket.on('connect', () => {
  console.log(`[connected] socket id=${socket.id}`);
  console.log('Waiting for events... (trigger POST /simulation/start in another terminal)\n');
});

socket.on('simulationStarted', (state) => {
  console.log(`>>> simulationStarted  name="${state.name}"  startedAt=${state.startedAt}`);
});

socket.on('scoreUpdate', (p) => {
  console.log(
    `  t=${p.secondsElapsed}s  match#${p.matchIndex}  ${p.homeScore}:${p.awayScore}  (total=${p.totalGoals})`,
  );
});

socket.on('simulationFinished', (state) => {
  console.log(`>>> simulationFinished  totalGoals=${state.totalGoals}`);
  console.log('matches:', state.matches);
});

socket.on('disconnect', () => console.log('[disconnected]'));
