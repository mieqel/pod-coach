/*
 * Moving between screens, and the help text for every screen.
 */

/* navigation */
const HEART =
  '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.6 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.3 3.5 4.2 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
const VIEWS = [
  'home',
  'drill',
  'edit',
  'result',
  'clients',
  'pods',
  'tests',
  'test',
  'settings',
  'prefs',
  'backup',
  'help',
];
let cur = 'home',
  lastTab = 'home';
const TITLES = {
  home: 'Drills',
  drill: 'Drill',
  edit: 'Edit drill',
  result: 'Result',
  clients: 'Results',
  pods: 'My pods',
  tests: 'Tests',
  test: 'Test',
  settings: 'Settings',
  prefs: 'Sound & voice',
  backup: 'Backup',
  help: 'Help',
};
const TABOF = {
  home: 'home',
  drill: 'home',
  edit: 'home',
  tests: 'tests',
  test: 'tests',
  pods: 'pods',
  clients: 'clients',
  settings: 'settings',
  prefs: 'settings',
  backup: 'settings',
  help: 'settings',
};
function show(v, push = true) {
  if (R && v !== 'run') return;
  if (TP && v !== TP.view) tpStop();
  cur = v;
  for (const x of VIEWS) $('v-' + x).hidden = x !== v;
  const tab = TABOF[v] || lastTab;
  lastTab = tab;
  $('title').textContent = TITLES[v] || '';
  $('top').classList.toggle('flat', v === 'test');
  for (const b of $('tabbar').children) b.setAttribute('aria-current', b.dataset.go === tab);
  if (v === 'home') renderHome();
  if (v === 'drill') renderDrill();
  if (v === 'edit') renderEdit();
  if (v === 'clients') renderClients();
  if (v === 'pods') renderPods();
  if (v === 'tests') renderTests();
  if (v === 'test') renderTest();
  if (v === 'prefs') renderPrefs();
  if (v === 'settings') renderSettings();
  renderTip(v);
  window.scrollTo(0, 0);
  if (push)
    try {
      history.pushState({ v }, '');
    } catch (e) {}
}
try {
  history.replaceState({ v: 'home' }, '');
} catch (e) {}
window.addEventListener('popstate', (e) => {
  if (R) {
    try {
      history.pushState({ v: 'run' }, '');
    } catch (x) {}
    return;
  }
  show(e.state?.v || 'home', false);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (b) show(b.dataset.go);
});
$('pill').onclick = () => show('pods');
/* explanations for every screen: [short tip, [[heading, text], ...]] */
const GUIDE = {
  home: [
    "Pick a drill card to set it up and start. Cards show the pods lit in that drill's pattern.",
    [
      [
        'Drill cards',
        'Each card is a ready-made training. The coloured pods show its pattern; underneath are the pods it uses, rounds and total time. Use the filters (Reaction, Footwork…) to narrow the list.',
      ],
      [
        'Starting a drill',
        "Tap a card, choose who's training, then press Start. Start switches on the right pods for you.",
      ],
      [
        'Making your own',
        '+ New drill makes a blank drill. You can change everything: type, timing, how long lights stay on, colours and steps.',
      ],
      [
        'Drill types',
        'Random reaction, Sequence, Home base, Clear all, Go / No-go, Find the colour, Memory pattern, Players compete, Step sequence (your own order, timed) and Beep test (levels).',
      ],
    ],
  ],
  drill: [
    "Choose who's training, then press Start. Start switches on the right pods for you.",
    [
      [
        'How to play',
        'Open How to play for the steps and the settings: pods, rounds, rest, how long a light stays on and total time. Edit drill changes them.',
      ],
      [
        "Who's training",
        'Pick a client to save the result to their history. Pick "No client" for a quick go that isn\'t saved.',
      ],
      [
        'Quick connect',
        "Switches on exactly the pods this drill needs and turns the others off, so the pods match the training. Start does this too if they aren't on yet. Tap a pod number to switch one on or off by hand.",
      ],
      [
        'Beeps, voice and colorblind mode',
        'These are in Settings and apply to every drill and test.',
      ],
      ['Favourite', 'The star at the top keeps this drill at the top of your list.'],
      [
        'Start on hit',
        "For step sequences: the first pod lights and the clock starts when it's hit.",
      ],
    ],
  ],
  edit: [
    'Every change saves straight away. The main choices are at the top; More options has the fine-tuning.',
    [
      [
        'Drill type',
        'Choose how the pods behave. The line under the types explains the one you picked.',
      ],
      [
        'How long each light stays on',
        'Until hit means no time pressure. A time (3 s, 2 s…) means a light not hit in time counts as a miss and moves on. Shorter is harder.',
      ],
      [
        'Colours',
        "Pick one or more colours. More options sets how they're used: random, in order, one per pod, or a new colour each round.",
      ],
      [
        'More options',
        'The exact light time, the gap between lights, the countdown, and ending a round after a number of hits. Duplicate and Delete are at the bottom.',
      ],
      [
        'Steps',
        "For step sequences: set each step's pod and colour, add or remove steps, or switch to random order.",
      ],
    ],
  ],
  tests: [
    'Standard fitness tests with set-up, distances and steps. Tap one to see how to set it up.',
    [
      [
        'Test cards',
        'The picture shows where the pods go and the route between them. Timed tests score the fastest time; level tests score how far you get; score tests count hits.',
      ],
      ['Best results', 'Once a client has done a test, their best shows on the card.'],
      ['Search', 'Type a name or goal, such as agility or stamina.'],
    ],
  ],
  test: [
    'Read the set-up, place your pods on the map, then Start now or Start on hit.',
    [
      [
        'Set-up and distances',
        'How to lay out the pods and how far apart. Distances are given in yards and metres.',
      ],
      ['Steps', 'The order the pods light, with their colours. The number is the spot on the map.'],
      [
        'Place your pods',
        "Drag each of your pods onto its spot on the map (or tap a pod, then a spot). Light them up shows each pod in its spot's colour so you can carry it to the right place. The app remembers this for each test.",
      ],
      ['Quick connect', 'Turns on the pods you placed on the map and turns the rest off.'],
      [
        'Start or Start on hit',
        "Start counts down, then the first pod lights. Start on hit lights the first pod and starts the clock when it's hit.",
      ],
      [
        'Customize this test',
        'Change the pods, speed, colours or length. Your version gets its own leaderboard.',
      ],
      ['Leaderboard', "Each client's best on this test."],
    ],
  ],
  result: [
    'Your score, how it compares, and where to improve.',
    [
      ['Big number', 'Hits, time or level, depending on the drill.'],
      ['Badges', 'Show a new personal best compared with earlier results for this client.'],
      ['Time for each step', 'In timed tests, the red bar is the slowest leg: the one to work on.'],
      ['Go again', 'Runs the same drill or test straight away.'],
    ],
  ],
  pods: [
    'Add each pod once, then Connect all brings them back every time.',
    [
      [
        'Add a pod',
        "Switch on one pod, press + Add a pod and pick a BlazePod in the list. Chrome lists pods you've already added too; if you pick one of those it flashes and the app tells you.",
      ],
      ['Connect all', "Reconnects every pod you've added, in the same order."],
      [
        'Pod numbers',
        'Show pod numbers lights each pod in turn. Tap a real pod and its card here lights up. Move up changes the numbering.',
      ],
      ['Battery', 'Each connected pod shows its battery. The bar turns red under 20%.'],
      [
        'Colours and brightness',
        'Set pod brightness, check each colour on the pods, and fine-tune any colour with the sliders.',
      ],
      [
        "If a pod won't connect",
        'Close the BlazePod app, make sure the pod is on, and turn off other Bluetooth devices: phones only allow a limited number of connections. Screenshot the connection log for help.',
      ],
    ],
  ],
  clients: [
    'Pick a client to see their progress and history.',
    [
      [
        'Clients',
        'Add a client by name. Pick them before a drill or test and their results save here.',
      ],
      [
        'Progress',
        'Bars for each drill or test over time. For reaction and timed results shorter is faster; for the beep test longer is better.',
      ],
      [
        'History',
        'Every session with its result. Remove an entry if it was a mistake (you can undo).',
      ],
    ],
  ],
  settings: [
    "Training sounds and everything that isn't training.",
    [
      [
        'During training',
        'Beeps, voice coach and colorblind mode. They apply to every drill and test.',
      ],
      ['Clients and results', 'Same as the Results tab.'],
      ['Pods', 'Connect, number and tune your pods.'],
      ['Back up and restore', 'Copy all your data to move it to another phone.'],
      ['Help', 'How the app works and credits.'],
    ],
  ],
  prefs: [
    'Sound and voice settings for training.',
    [
      ['Beeps', 'A beep for each light, the countdown and the end of rounds.'],
      [
        'Voice coach',
        "Spoken rounds, rests, colour calls and finishing times. Uses the phone's voice.",
      ],
    ],
  ],
  backup: [
    'Your data is stored on this phone only.',
    [
      [
        'Copy backup',
        'Copies all drills, clients and results as text. Paste it somewhere safe, like a note or email to yourself.',
      ],
      ['Restore', 'Paste a backup into the box and press Restore. You can undo straight after.'],
    ],
  ],
  help: ['The basics of the app in one place.', []],
};
function renderTip(v) {
  $('tip').hidden = true;
}
$('tip').onclick = (e) => {
  if (e.target.id === 'tip-ok') {
    S.tips[cur] = 1;
    save();
    renderTip(cur);
  }
  if (e.target.id === 'tip-more') openGuide(cur);
};
function openGuide(v) {
  const g = GUIDE[v] || GUIDE.home;
  $('sh-t').textContent = TITLES[v] || 'Help';
  $('sh-b').innerHTML =
    `<p>${g[0]}</p>` + g[1].map(([h, t]) => `<div><h4>${h}</h4><p>${t}</p></div>`).join('');
  $('sheet').hidden = false;
  $('sh-x').focus();
}
$('help-b').onclick = () => openGuide(cur);
$('sheet').onclick = (e) => {
  if (e.target.id === 'sheet' || e.target.id === 'sh-x') $('sheet').hidden = true;
  if (e.target.id === 'sh-reset') {
    S.tips = {};
    save();
    $('sheet').hidden = true;
    renderTip(cur);
    toast('Tip cards are back');
  }
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('sheet').hidden = true;
});
function renderPill() {
  const n = S.podOrder.length,
    on = podCount();
  $('pill-dots').innerHTML = S.podOrder
    .slice(0, 12)
    .map((_, i) => `<i class="${podDev(i) ? 'on' : ''}"></i>`)
    .join('');
  $('pill-t').textContent = n ? (on ? `${on} connected` : 'Not connected') : 'Add pods';
}
