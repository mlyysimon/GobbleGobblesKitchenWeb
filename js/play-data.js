/* GobbleGobbleGadgets — Play & Learn content.
   Stage descriptions, real-kitchen video slots, related links and the "Inside the PIC32" insights live here,
   separate from the game logic in play.js. Replace placeholder text and add video `src` values as assets arrive.
   Names wrapped in <span class="tbd"> are placeholders to confirm against the final source code. */
(function () {
  const GGG = (window.GGG = window.GGG || {});
  const tbd = (s) => `<code class="tbd" title="Placeholder name: confirm against final source">${s}</code>`;

  GGG.INGREDIENTS = [
    { id: 'pumpkin', name: 'Pumpkin' }, { id: 'sugar', name: 'Sugar' }, { id: 'eggs', name: 'Eggs' },
    { id: 'butter', name: 'Butter' }, { id: 'milk', name: 'Milk' }, { id: 'spice', name: 'Spice' }
  ];
  /* Example pumpkin-pie recipe for the browser game; swap for the real game's ingredient list. */
  GGG.RECIPE = [{ id: 'pumpkin', qty: 2 }, { id: 'eggs', qty: 2 }, { id: 'spice', qty: 1 }];
  GGG.REQUIRED_PICKS = 3;
  GGG.MIX_MS = 3500;
  GGG.OVEN = { yellow: 4000, green: 2000, red: 4000 }; // documented phase timings

  GGG.STAGE_ORDER = ['welcome', 'fridge', 'mixer', 'oven', 'results'];
  GGG.STAGES = {
    welcome: {
      label: 'Welcome', num: '00', station: 'The Welcome Counter', title: 'Chef Gobbles Needs a Sous-Chef',
      sub: 'Chef Gobbles wants a pumpkin pie. Read the order and start a guided run; the GobbleWatch starts ticking the moment you do.',
      how: {
        what: 'The start/action button begins the game; Chef Gobbles introduces the challenge on the Kitchen LCD and sends the player to the fridge.',
        inputs: ['Start/action button'], outputs: ['Kitchen LCD (SPI)', 'Typewriter dialogue'],
        role: 'GameService starts the game timer: 20 s of inactivity or 100 s of total play resets the physical game.'
      },
      video: { title: 'Power-up and welcome screen', caption: 'The Kitchen LCD shows Chef Gobbles, and a player presses the start/action button.', dur: 18, src: '' },
      related: [['function.html#welcome', 'How the welcome works (Function)'], ['software.html#architecture', 'Event-driven architecture'], ['software.html#game-service', 'GameService state machine'], ['software.html#typewriter', 'Typewriter-style messages'], ['electrical.html#system-overview', 'System block diagram']],
      intro: 'welcome-intro'
    },
    fridge: {
      label: 'Fridge', num: '01', station: 'The Fridge', title: "Let's Go Shopping!",
      sub: "Open the fridge, steer the joystick to an ingredient, dial in the amount, and press confirm. Collect three ingredients, then shut the door.",
      how: {
        what: 'An IR sensor notices the door; a small LCD inside shows the ingredient shelf you browse with a joystick.',
        inputs: ['IR door sensor (GPIO)', 'Analog joystick (ADC)', 'Quantity slider (ADC)', 'Confirm button'],
        outputs: ['Fridge LCD (SPI)', 'Kitchen LCD prompts'],
        role: 'FridgeService records the selection and reports back to GameService when the door closes on a full basket.'
      },
      video: { title: 'Opening the fridge and picking ingredients', caption: 'A player opens the door, scrolls the ingredient shelf with the joystick and confirms three picks.', dur: 24, src: '' },
      related: [['function.html#fridge', 'How the fridge plays (Function)'], ['software.html#fridge-service', 'FridgeService state machine'], ['software.html#door-checker', 'Door and joystick event checkers'], ['electrical.html#slider', 'Slider and ADC inputs'], ['electrical.html#ir-sensor', 'IR sensor circuit'], ['electrical.html#joystick', 'Joystick and ADC'], ['software.html#lcd-hal', 'FridgeDisplay and LCD HAL']],
      intro: 'fridge-intro'
    },
    mixer: {
      label: 'Mixer', num: '02', station: 'The Mixer', title: 'Give It a Whirl!',
      sub: 'Press the mixer button and a servo rotates the mixing bowl. When mixing finishes, the batter is ready for the oven.',
      how: {
        what: 'The mixer button starts a servo-driven mechanism that rotates the mixing bowl to simulate mixing.',
        inputs: ['Mixer button'], outputs: ['Mixer servo', 'Kitchen LCD prompts'],
        role: 'MixerService drives the servo and tells GameService when mixing is finished.'
      },
      video: { title: 'The servo rotating the mixing bowl', caption: 'After the mixer button press, the servo rotates the bowl, then the game moves on to the oven.', dur: 14, src: '' },
      related: [['function.html#mixer', 'How mixing plays (Function)'], ['software.html#mixer-service', 'MixerService'], ['electrical.html#motors', 'Servo interface'], ['mechanical.html#mixer', 'Mixer assembly'], ['software.html#timers', 'Timers and integration']],
      intro: 'mixer-intro'
    },
    oven: {
      label: 'Oven', num: '03', station: 'The Oven', title: 'Bake It Just Right!',
      sub: 'Press the oven button to start baking, then press it again while Chef Gobbles shows the green phase.',
      how: {
        what: 'Chef Gobbles shows the current oven phase on the Kitchen LCD: yellow (4 s), green (2 s), red (4 s). The browser draws it as a gauge.',
        inputs: ['Oven button'], outputs: ['Oven phase on Kitchen LCD', 'Oven result to GameService'],
        role: 'OvenService turns timer events into phase changes and reports which phase the button press landed in.'
      },
      video: { title: 'Stopping the oven in the green zone', caption: 'Chef Gobbles calls out the oven phases and a player presses the oven button in the green window.', dur: 16, src: '' },
      related: [['function.html#oven', 'How the oven plays (Function)'], ['software.html#oven-service', 'OvenService state machine'], ['software.html#partial-redraw', 'Gauge drawing and partial redraws'], ['software.html#timers', 'Timer configuration']],
      intro: 'oven-intro'
    },
    results: {
      label: 'Results', longLabel: 'Treat & Results', num: '04', station: 'Treat & Results', title: 'The Verdict',
      sub: 'See your final score and find out whether your pie earned a treat from the dispenser.',
      how: {
        what: 'The Kitchen LCD shows the final score. A treat is dispensed only for a perfect score, or for a perfect fridge score plus an oven stop in the yellow phase.',
        inputs: ['Oven result and fridge score'], outputs: ['Final score screen', 'Dispenser actuator (when earned)'],
        role: 'GameService decides whether a treat is earned and asks TreatService to dispense it, then resets for the next player.'
      },
      video: { title: 'Final score and treat dispensing', caption: 'The Kitchen LCD shows the final score, and the dispenser releases a treat when one is earned.', dur: 15, src: '' },
      related: [['function.html#scoring', 'Scoring and completion (Function)'], ['software.html#treat-service', 'TreatService'], ['mechanical.html#dispenser', 'Treat dispensing mechanism'], ['software.html#game-service', 'Scoring and game reset'], ['process.html#gameplay-testing', 'Gameplay testing']],
      intro: 'treat-intro'
    }
  };

  /* Insight flow nodes: [label, kind] where kind is hw (hardware), fn (function), evt (event), svc (service) */
  GGG.INSIGHTS = {
    'welcome-intro': {
      stage: 'welcome', title: 'Meet the brain of the kitchen', tags: ['PIC32', 'Hardware init', 'Event-driven'],
      body: `<p>One PIC32 microcontroller runs the whole kitchen. At power-up it configures its pins, analog inputs, SPI bus and timers, then starts an <b>event-driven framework</b>.</p><p>Instead of one giant loop, each station is a small <b>service</b> with its own state machine. Services sleep until an event arrives, react quickly, and go back to waiting.</p>`,
      flow: [['Power on', 'hw'], ['Hardware init', 'fn'], ['Event framework', 'fn'], ['GameService', 'svc']],
      link: ['software.html#architecture', 'Explore the software architecture']
    },
    'welcome-chat': {
      stage: 'welcome', title: 'Chef Gobbles is getting impatient', tags: ['Game timer', 'KitchenDisplay', 'Typewriter text'],
      body: `<p>In the physical kitchen, a running game timer drives the commentary: as time passes, <code>GameService</code> has Chef Gobbles say increasingly impatient lines. Here you can click to hurry him along.</p><p>Each line is drawn on the Kitchen LCD one character at a time: a short timer fires, <code>KitchenDisplay</code> draws the next letter, and the timer restarts until the line is done.</p>`,
      flow: [['Game timer', 'fn'], ['ES_TIMEOUT', 'evt'], ['GameService', 'svc'], ['KitchenDisplay', 'fn'], ['Kitchen LCD', 'hw']],
      link: ['software.html#typewriter', 'See typewriter-style messages']
    },
    'welcome-start': {
      stage: 'welcome', title: 'A new game begins', tags: ['GameService', 'ES_BUTTON', 'Timeouts'],
      body: `<p>The start/action press becomes an <code>ES_BUTTON</code> event. <code>GameService</code> leaves its waiting state, clears the previous score, and sends the player to the fridge.</p><p>It also starts two independent timeouts: <b>20 seconds of inactivity</b> or <b>100 seconds of total play</b> each reset the game to its initial state. (The browser version does not enforce them.)</p>`,
      flow: [['Start/action button', 'hw'], ['ES_BUTTON', 'evt'], ['GameService', 'svc'], ['20 s / 100 s timers', 'fn'], ['FridgeService', 'svc']],
      link: ['software.html#game-service', 'View the GameService state machine']
    },
    'fridge-intro': {
      stage: 'fridge', title: 'The fridge is waiting', tags: ['IR sensor', 'Event checker', 'Polling'],
      body: `<p><code>FridgeService</code> is idle until the door opens. Meanwhile an <b>event checker</b> keeps asking the IR sensor whether anything has changed. Event checkers are tiny functions the framework calls over and over; they only post an event when a reading <i>changes</i>.</p>`,
      flow: [['IR Sensor', 'hw'], ['DoorIsOpen()', 'fn'], ['CheckDoor()', 'fn']],
      link: ['software.html#event-checkers', 'Read about event checkers']
    },
    'fridge-door': {
      stage: 'fridge', title: 'You opened the fridge!', tags: ['IR sensor', 'Digital GPIO', 'ES_DOOR_OPEN'],
      body: `<p>The IR sensor changes its digital output. <code>CheckDoor()</code> detects the change and posts <code>ES_DOOR_OPEN</code> to <code>FridgeService</code>.</p><p>The service moves into its selecting state and asks <code>FridgeDisplay</code> to light up the ingredient shelf.</p>`,
      flow: [['IR Sensor', 'hw'], ['DoorIsOpen()', 'fn'], ['CheckDoor()', 'fn'], ['ES_DOOR_OPEN', 'evt'], ['FridgeService', 'svc']],
      link: ['software.html#fridge-service', 'Explore FridgeService']
    },
    'fridge-joystick': {
      stage: 'fridge', title: 'Joystick moved', tags: ['Analog joystick', 'ADC', 'CheckJoystick()'],
      body: `<p>An analog joystick is two potentiometers, one per axis. The PIC32's <b>ADC</b> turns each voltage into a number, and <code>CheckJoystick()</code> compares the numbers against thresholds to decide whether you pushed up, down, left or right.</p><p>Only a new direction posts an event, so holding the stick does not scroll forever. <code>FridgeDisplay</code> then redraws just the two tiles whose highlight changed.</p>`,
      flow: [['Joystick', 'hw'], ['ADC reading', 'fn'], ['CheckJoystick()', 'fn'], ['FridgeService', 'svc'], ['Fridge LCD cursor', 'hw']],
      link: ['electrical.html#joystick', 'See the joystick and ADC interface']
    },
    'fridge-qty': {
      stage: 'fridge', title: 'Quantity slider moved', tags: ['Slide potentiometer', 'ADC', 'Selection data'],
      body: `<p>The quantity slider is a slide potentiometer. Its ADC reading is mapped into a small range of amounts, stored with the current ingredient in <code>FridgeService</code>'s selection data, and shown on the Fridge LCD.</p>`,
      flow: [['Quantity slider', 'hw'], ['ADC reading', 'fn'], ['Map to amount', 'fn'], ['FridgeService', 'svc'], ['Fridge LCD', 'hw']],
      link: ['electrical.html#slider', 'See the slider and ADC inputs']
    },
    'fridge-confirm': {
      stage: 'fridge', title: 'Ingredient confirmed', tags: ['Button HAL', 'ES_BUTTON', 'FridgeService'],
      body: `<p>The confirm button is read through the <b>Button HAL</b>, which filters out contact bounce so one press is one event. <code>ES_BUTTON</code> reaches <code>FridgeService</code>, which saves the ingredient and amount, then updates the basket on the LCD.</p>`,
      flow: [['Confirm button', 'hw'], ['Button HAL', 'fn'], ['ES_BUTTON', 'evt'], ['FridgeService', 'svc'], ['FridgeDisplay', 'fn']],
      link: ['software.html#hal', 'Explore the hardware interfaces']
    },
    'fridge-incomplete': {
      stage: 'fridge', title: 'Not so fast!', tags: ['Guard condition', 'FridgeService'],
      body: `<p>The door-closed event still arrives, but <code>FridgeService</code> checks a <b>guard condition</b> first: is the basket full? It is not, so the service stays where it is and shows a reminder instead of moving on.</p>`,
      flow: [['IR Sensor', 'hw'], ['CheckDoor()', 'fn'], [tbd('ES_DOOR_CLOSED'), 'evt'], ['FridgeService: guard fails', 'svc']],
      link: ['software.html#fridge-service', 'View the FridgeService transitions']
    },
    'fridge-complete': {
      stage: 'fridge', title: 'Fridge complete!', tags: ['State machine', 'GameService', 'Mixer next'],
      body: `<p>This time the guard passes. <code>FridgeService</code> returns to idle and posts a "fridge finished" event to <code>GameService</code>, which updates the Kitchen LCD instructions and wakes the mixer.</p>`,
      flow: [[tbd('ES_DOOR_CLOSED'), 'evt'], ['FridgeService', 'svc'], [tbd('ES_FRIDGE_DONE'), 'evt'], ['GameService', 'svc'], ['MixerService', 'svc']],
      link: ['software.html#game-service', 'See how GameService sequences stations']
    },
    'mixer-intro': {
      stage: 'mixer', title: 'The mixer is ready', tags: ['MixerService', 'Idle', 'Servo'],
      body: `<p><code>MixerService</code> is waiting for the mixer button. The servo holds the bowl still, and nothing else in the kitchen is blocked while it waits.</p>`,
      flow: [['Mixer button', 'hw'], ['Button HAL', 'fn'], ['MixerService: Idle', 'svc']],
      link: ['software.html#mixer-service', 'Explore MixerService']
    },
    'mixer-start': {
      stage: 'mixer', title: 'Servo on: the bowl rotates', tags: ['ES_BUTTON', 'Servo actuation', 'Timer'],
      body: `<p>The button press moves <code>MixerService</code> from idle to mixing. It commands the servo, which rotates the mixing bowl to simulate mixing, and starts a framework timer for the mixing time.</p><p>A hobby servo moves to the angle encoded in its control signal, so the PIC32 sets position rather than switching a motor on and off.</p>`,
      flow: [['Mixer button', 'hw'], ['ES_BUTTON', 'evt'], ['MixerService', 'svc'], ['Servo signal', 'fn'], ['Mixer servo', 'hw']],
      link: ['electrical.html#motors', 'See the servo interface']
    },
    'mixer-done': {
      stage: 'mixer', title: 'Mixing complete', tags: ['ES_TIMEOUT', 'GameService'],
      body: `<p>The timer expires and the framework posts <code>ES_TIMEOUT</code> to <code>MixerService</code>. It stops the servo motion, returns to idle and tells <code>GameService</code> the batter is ready for the oven.</p>`,
      flow: [['Framework timer', 'fn'], ['ES_TIMEOUT', 'evt'], ['MixerService', 'svc'], ['Servo stops', 'hw'], ['GameService', 'svc']],
      link: ['software.html#mixer-service', 'View MixerService']
    },
    'oven-intro': {
      stage: 'oven', title: 'Preheating', tags: ['OvenService', 'Oven button'],
      body: `<p><code>OvenService</code> waits for the oven button. During baking, Chef Gobbles shows the current phase (yellow, green or red) on the Kitchen LCD; the browser draws the same phases as a gauge.</p>`,
      flow: [['Oven button', 'hw'], ['OvenService: Idle', 'svc'], ['KitchenDisplay', 'fn']],
      link: ['software.html#oven-service', 'Explore OvenService']
    },
    'oven-start': {
      stage: 'oven', title: 'Baking: yellow phase', tags: ['Timed states', '4 s timer'],
      body: `<p><code>OvenService</code> enters its yellow state and starts a 4-second timer, and <code>KitchenDisplay</code> shows the yellow phase. Stopping now is underbaked, but a perfect fridge plus a yellow stop still earns a treat.</p>`,
      flow: [['Oven button', 'hw'], ['ES_BUTTON', 'evt'], ['OvenService: Yellow', 'svc'], ['Timer 4 s', 'fn'], ['Kitchen LCD phase', 'hw']],
      link: ['software.html#oven-service', 'View the oven state machine']
    },
    'oven-green': {
      stage: 'oven', title: 'Green zone: stop now!', tags: ['ES_TIMEOUT', '2 s window'],
      body: `<p>The 4-second timer expired. <code>ES_TIMEOUT</code> moves <code>OvenService</code> into green and starts a 2-second timer. Pressing the oven button now gives the best baking result.</p>`,
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Green', 'svc'], ['Timer 2 s', 'fn']],
      link: ['software.html#oven-service', 'View the oven state machine']
    },
    'oven-red': {
      stage: 'oven', title: 'Red zone: it is burning', tags: ['ES_TIMEOUT', '4 s window'],
      body: `<p>Another timeout, another state. <code>OvenService</code> is now in red with a final 4-second timer. Pressing the oven button now still ends the bake, but it is overbaked and cannot earn a treat.</p>`,
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Red', 'svc'], ['Timer 4 s', 'fn']],
      link: ['software.html#oven-service', 'View the oven state machine']
    },
    'oven-stop': {
      stage: 'oven', title: 'Oven stopped', tags: ['ES_BUTTON', 'Scoring', 'GameService'],
      body: `<p>Because each phase is its own state, scoring is simple: the service already knows which phase it was in when the oven button's <code>ES_BUTTON</code> arrived. It records the result and reports to <code>GameService</code>.</p>`,
      flow: [['Oven button', 'hw'], ['ES_BUTTON', 'evt'], ['OvenService', 'svc'], ['Phase result', 'fn'], ['GameService', 'svc']],
      link: ['software.html#game-service', 'See how results reach GameService']
    },
    'oven-burnt': {
      stage: 'oven', title: 'Burnt to a crisp', tags: ['ES_TIMEOUT', 'No input'],
      body: `<p>Nobody pressed the oven button, so the last timer expired in the red state. <code>OvenService</code> records a burnt result on its own. Timed states make "the player did nothing" just another event to handle.</p>`,
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Red', 'svc'], ['Burnt result', 'fn'], ['GameService', 'svc']],
      link: ['software.html#oven-service', 'View the oven state machine']
    },
    'treat-intro': {
      stage: 'results', title: 'Will there be a treat?', tags: ['GameService', 'Treat rule'],
      body: `<p>After baking, <code>GameService</code> shows the final score and checks the treat rule: a treat is dispensed only for a perfect score across all components, or for a perfect fridge score plus an oven stop in the yellow phase.</p>`,
      flow: [['Oven result', 'evt'], ['GameService', 'svc'], ['Treat rule', 'fn'], ['TreatService', 'svc']],
      link: ['function.html#scoring', 'Read the scoring rules']
    },
    'treat-dispense': {
      stage: 'results', title: "Treat earned!", tags: ['Dispenser actuation', 'Subsystem completion'],
      body: `<p>The treat rule passed, so <code>GameService</code> asks <code>TreatService</code> to dispense. It drives the dispenser actuator to release a treat, waits for the motion to finish, returns the mechanism to rest, and reports back so the game can reset.</p>`,
      flow: [['GameService', 'svc'], [tbd('ES_DISPENSE'), 'evt'], ['TreatService', 'svc'], ['Dispenser actuator', 'hw'], ['Treat', 'hw']],
      link: ['mechanical.html#dispenser', 'See the dispensing mechanism']
    },
    'treat-none': {
      stage: 'results', title: 'No treat this time', tags: ['Treat rule', 'Game reset'],
      body: `<p>Neither treat condition was met, so <code>GameService</code> never asks <code>TreatService</code> to dispense. The final score stays on the Kitchen LCD, then the game resets to its initial state for the next player.</p>`,
      flow: [['Final score', 'fn'], ['GameService: rule fails', 'svc'], ['Results shown', 'hw'], ['Reset', 'fn']],
      link: ['function.html#scoring', 'Read the scoring rules']
    },
    'results-score': {
      stage: 'results', title: 'How the score adds up', tags: ['Scoring', 'Treat rule'],
      body: `<p>The physical game evaluates ingredient selections, quantities and oven timing. A treat is dispensed only for a perfect score across all components, or a perfect fridge score plus a yellow-phase oven stop. The browser applies the same treat rule, but its point values are illustrative and not the PIC32's.</p>`,
      flow: [['Fridge result', 'svc'], ['Oven result', 'svc'], ['GameService', 'svc'], ['KitchenDisplay', 'fn'], ['Kitchen LCD', 'hw']],
      link: ['function.html#scoring', 'Read Scoring and Completion']
    },
    'results-reset': {
      stage: 'welcome', title: 'Back to the start', tags: ['Game reset', 'All services'],
      body: `<p>After the results screen, <code>GameService</code> resets each station service to its idle state and redraws the welcome screen, ready for the next player.</p>`,
      flow: [['GameService', 'svc'], [tbd('ES_RESET'), 'evt'], ['All services: Idle', 'svc'], ['Welcome screen', 'hw']],
      link: ['software.html#game-service', 'View the reset transition']
    }
  };

  GGG.DIALOGUE = [
    'Gobble gobble! Let\'s get cooking!',
    'Chop chop, time waits for no chicks!',
    'Is this really the time to just sit around and chat?',
    '*Chef Gobbles is judging you*',
    'Alright, get to work before I start yelling!',
    '*Chef Gobbles has started ignoring you*'
  ];
})();
