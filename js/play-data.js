/* GobbleGobbleGadgets — Play & Learn content.
   Stage descriptions, inputs and feedback, real-kitchen videos and the "Inside the PIC32" cards live here,
   separate from the game logic in play.js. */
(function () {
  const GGG = (window.GGG = window.GGG || {});

  GGG.INGREDIENTS = [
    { id: 'pumpkin', name: 'Pumpkin' }, { id: 'sugar', name: 'Sugar' }, { id: 'eggs', name: 'Eggs' },
    { id: 'butter', name: 'Butter' }, { id: 'milk', name: 'Milk' }, { id: 'spice', name: 'Spice' }
  ];
  /* Example pumpkin-pie recipe for the browser game; swap for the real game's ingredient list. */
  GGG.RECIPE = [{ id: 'pumpkin', qty: 2 }, { id: 'eggs', qty: 2 }, { id: 'spice', qty: 1 }];
  GGG.REQUIRED_PICKS = 3;
  GGG.MIX_MS = 5000; // the real mixer spins for 5 s
  GGG.OVEN = { yellow: 4000, green: 2000, red: 4000 }; // documented phase timings

  GGG.STAGE_ORDER = ['welcome', 'fridge', 'mixer', 'oven', 'results'];
  GGG.STAGES = {
    welcome: {
      label: 'Welcome', num: '00', station: 'The Welcome Screen', title: 'Chef Gobbles Needs a Sous-Chef',
      sub: 'The kitchen display shows a welcome screen. Press Start and Chef Gobbles introduces himself and asks you to make him a pumpkin pie, then shows a fridge icon to send you to the first station.',
      io: {
        inputs: ['Press the Start/Action button'],
        feedback: ['Welcome screen on the kitchen display', 'Chef Gobbles’ introduction, one line every 3.5 s', 'Fridge icon: your next step']
      },
      video: { src: 'media/home/01-welcome.mp4', poster: 'img/home/01-welcome-poster.jpg', title: 'Welcome and introduction' },
      intro: 'welcome-intro'
    },
    fridge: {
      label: 'Fridge', num: '01', station: 'The Fridge', title: "Let's Go Shopping!",
      sub: 'Open the fridge, pick each ingredient on the fridge screen with the joystick, set how much to add, and press Start/Action to confirm. Choose Finish when you are done, then close the door.',
      io: {
        inputs: ['Open and close the fridge door', 'Joystick: pick an ingredient, set the amount, choose Continue or Finish', 'Start/Action button to confirm'],
        feedback: ['Fridge screen: ingredient grid, quantity bar and confirmation', 'Chef Gobbles’ reminders if the door closes too early or stays open', 'Mixer icon once the door is closed']
      },
      video: { src: 'media/home/02-fridge.mp4', poster: 'img/home/02-fridge-poster.jpg', title: 'Shopping in the fridge' },
      intro: 'fridge-intro'
    },
    mixer: {
      label: 'Mixer', num: '02', station: 'The Mixer', title: 'Give It a Whirl!',
      sub: 'Press the mixer button and a servo spins the mixing bowl. After a few seconds it stops by itself, and Chef Gobbles points you to the oven.',
      io: {
        inputs: ['Press the mixer button'],
        feedback: ['The bowl spins for 5 s', 'Oven icon on the kitchen display']
      },
      video: { src: 'media/home/03-mixer.mp4', poster: 'img/home/03-mixer-poster.jpg', title: 'The mixing bowl spinning' },
      intro: 'mixer-intro'
    },
    oven: {
      label: 'Oven', num: '03', station: 'The Oven', title: 'Bake It Just Right!',
      sub: 'Press the oven button to start baking while Chef Gobbles calls out Yellow, Green and Red. Press it again on Green for a perfect bake. Wait too long and he stops the oven for you, but the pie will be burnt.',
      io: {
        inputs: ['Press the oven button to start', 'Press it again to stop'],
        feedback: ['Yellow (4 s), Green (2 s) and Red (4 s) on the kitchen display', 'Chef Gobbles comments on the bake, then tastes the pie']
      },
      video: { src: 'media/home/04-oven-treat.mp4', poster: 'img/home/04-oven-treat-poster.jpg', title: 'Baking and the treat' },
      intro: 'oven-intro'
    },
    results: {
      label: 'Results', longLabel: 'Treat & Results', num: '04', station: 'Treat & Results', title: 'The Verdict',
      sub: 'Chef Gobbles tastes the pie and gives a score. A great pie earns a Reese’s treat, dropped from the dispenser into the oven. The game then returns to the welcome screen.',
      io: {
        inputs: ['Nothing to press: your fridge and oven results are scored'],
        feedback: ['Score and one of 12 reactions from Chef Gobbles', 'A treat in the oven when earned', 'Back to the welcome screen']
      },
      video: null,
      intro: 'treat-intro'
    }
  };

  /* "Inside the PIC32" cards. flow nodes: [label, kind], kind is hw (hardware), fn (function), evt (event), svc (service) */
  GGG.INSIGHTS = {
    'welcome-intro': {
      stage: 'welcome', title: 'One chip runs the whole kitchen',
      body: 'A single PIC32 drives two screens, four buttons, a joystick, an IR sensor and two servos. Each station is its own small state machine that waits for events.',
      flow: [['Power on', 'hw'], ['Hardware init', 'fn'], ['GameService', 'svc'], ['Welcome screen', 'hw']]
    },
    'welcome-chat': {
      stage: 'welcome', title: 'A timer runs the intro',
      body: 'In the kitchen you don’t click through the intro: a 3.5 s message timer shows the next line each time it expires.',
      flow: [['Message timer', 'fn'], ['ES_TIMEOUT', 'evt'], ['GameService', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'welcome-start': {
      stage: 'welcome', title: 'The game begins',
      body: 'Start becomes an ES_BUTTON event and GameService begins the intro. Once it ends, GameService starts the GobbleWatch and a 20 s inactivity timer, then wakes the fridge.',
      flow: [['Start button', 'hw'], ['ES_BUTTON', 'evt'], ['GameService', 'svc'], ['FridgeService', 'svc']]
    },
    'fridge-intro': {
      stage: 'fridge', title: 'Watching the door',
      body: 'An IR sensor inside the fridge sees the door. An event checker polls it and posts an event only when the door changes state.',
      flow: [['IR sensor', 'hw'], ['CheckDoor()', 'fn'], ['FridgeService', 'svc']]
    },
    'fridge-door': {
      stage: 'fridge', title: 'Door open!',
      body: 'The door no longer reflects the IR beam back to the sensor, so CheckDoor() posts ES_DOOR_OPEN and the fridge screen shows the ingredient grid.',
      flow: [['IR sensor', 'hw'], ['CheckDoor()', 'fn'], ['ES_DOOR_OPEN', 'evt'], ['FridgeService', 'svc'], ['Fridge LCD', 'hw']]
    },
    'fridge-joystick': {
      stage: 'fridge', title: 'One push, one step',
      body: 'Each joystick axis is a potentiometer read by the ADC. A push counts once it moves 200 counts from center, and the stick must return near center before the next one, so holding it does not keep scrolling.',
      flow: [['Joystick', 'hw'], ['ADC', 'fn'], ['CheckJoystick()', 'fn'], ['ES_JOYSTICK', 'evt'], ['FridgeService', 'svc']]
    },
    'fridge-qty': {
      stage: 'fridge', title: 'The joystick sets the amount',
      body: 'In the kitchen, the amount comes from how far you hold the joystick sideways. It is read every 50 ms and mapped to each ingredient’s units, from grams of pumpkin to single eggs.',
      flow: [['Joystick X', 'hw'], ['ADC every 50 ms', 'fn'], ['Map to amount', 'fn'], ['Fridge LCD bar', 'hw']]
    },
    'fridge-confirm': {
      stage: 'fridge', title: 'Ingredient confirmed',
      body: 'Start/Action saves the ingredient and amount. Choosing an amount of 0 takes the ingredient back out of the basket.',
      flow: [['Start/Action button', 'hw'], ['ES_BUTTON', 'evt'], ['FridgeService', 'svc'], ['Fridge LCD', 'hw']]
    },
    'fridge-incomplete': {
      stage: 'fridge', title: 'Not so fast!',
      body: 'Closing the door before Finish still posts ES_DOOR_CLOSED, but FridgeService stays put and Chef Gobbles says: “You’re not quite done with the fridge yet.”',
      flow: [['IR sensor', 'hw'], ['ES_DOOR_CLOSED', 'evt'], ['FridgeService', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'fridge-complete': {
      stage: 'fridge', title: 'Fridge complete',
      body: 'On Finish, FridgeService scores your basket and sends it to GameService. Once the door closes, the mixer is next.',
      flow: [['ES_DOOR_CLOSED', 'evt'], ['FridgeService', 'svc'], ['ES_SCORE', 'evt'], ['GameService', 'svc'], ['MixerService', 'svc']]
    },
    'mixer-intro': {
      stage: 'mixer', title: 'Waiting for the button',
      body: 'MixerService ignores everything until GameService turns it on and the mixer button is pressed.',
      flow: [['Mixer button', 'hw'], ['ES_BUTTON', 'evt'], ['MixerService', 'svc']]
    },
    'mixer-start': {
      stage: 'mixer', title: 'A servo that never stops turning',
      body: 'The FS90R is a continuous-rotation servo: its pulse width sets speed and direction instead of an angle. The bowl is screwed straight onto it, and a 5 s timer times the spin.',
      flow: [['Mixer button', 'hw'], ['MixerService', 'svc'], ['PWM pulse', 'fn'], ['FS90R servo', 'hw']]
    },
    'mixer-done': {
      stage: 'mixer', title: 'Mixing done',
      body: 'When the 5 s timer expires, MixerService stops the servo and tells GameService, which shows the oven icon.',
      flow: [['5 s timer', 'fn'], ['ES_TIMEOUT', 'evt'], ['MixerService', 'svc'], ['GameService', 'svc']]
    },
    'oven-intro': {
      stage: 'oven', title: 'One timer, three colors',
      body: 'OvenService waits for the oven button. A single timer, restarted with a new length for each color, runs the whole bake.',
      flow: [['Oven button', 'hw'], ['OvenService', 'svc'], ['Oven timer', 'fn']]
    },
    'oven-start': {
      stage: 'oven', title: 'Yellow: 4 s',
      body: 'Stopping now gives an underbaked pie, but a perfect fridge plus a yellow stop still earns a treat.',
      flow: [['Oven button', 'hw'], ['ES_BUTTON', 'evt'], ['OvenService: Yellow', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'oven-green': {
      stage: 'oven', title: 'Green: 2 s',
      body: 'This is the perfect window. Press now!',
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Green', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'oven-red': {
      stage: 'oven', title: 'Red: 4 s',
      body: 'The pie is burning. If nobody presses, the last timeout stops the oven anyway.',
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Red', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'oven-stop': {
      stage: 'oven', title: 'The state is the score',
      body: 'Each color is its own state, so the score is simply where the button press landed: yellow 2, green 20, red 200.',
      flow: [['Oven button', 'hw'], ['OvenService', 'svc'], ['ES_SCORE', 'evt'], ['GameService', 'svc']]
    },
    'oven-burnt': {
      stage: 'oven', title: 'Burnt!',
      body: 'Nobody pressed, so the red timeout ends the bake on its own, and Chef Gobbles cries “WHAT HAVE YOU DONE TO MY KITCHEN!”',
      flow: [['ES_TIMEOUT', 'evt'], ['OvenService: Red', 'svc'], ['ES_SCORE', 'evt'], ['GameService', 'svc']]
    },
    'treat-intro': {
      stage: 'results', title: 'Scores that never collide',
      body: 'Fridge scores are 0, 1, 10 or 11 and oven scores are 2, 20 or 200, so every total is unique and picks one of 12 reactions.',
      flow: [['Fridge score', 'svc'], ['Oven score', 'svc'], ['GameService', 'svc'], ['Kitchen LCD', 'hw']]
    },
    'treat-dispense': {
      stage: 'results', title: 'Treat earned!',
      body: 'A total of 31 (perfect) or 13 (perfect fridge, yellow oven) triggers the dispenser. The servo eases to the drop position over 1 s in 20 ms steps, pauses 1 s, then returns.',
      flow: [['GameService', 'svc'], ['ES_TREAT_DISPENSE', 'evt'], ['TreatService', 'svc'], ['DF9GMS servo', 'hw']]
    },
    'treat-none': {
      stage: 'results', title: 'No treat this time',
      body: 'Any other total skips the dispenser, and the game heads back to the welcome screen.',
      flow: [['GameService', 'svc'], ['Score shown', 'hw'], ['Welcome screen', 'hw']]
    },
    'results-score': {
      stage: 'results', title: 'How the score adds up',
      body: 'One star each for the right ingredients, the right amounts, and stopping the oven on green. A treat drops for all three stars, or for both fridge stars with a yellow stop.',
      flow: [['Fridge score', 'svc'], ['Oven score', 'svc'], ['GameService', 'svc']]
    },
    'results-reset': {
      stage: 'welcome', title: 'Back to the start',
      body: 'GameService returns every station to its inactive state and redraws the welcome screen for the next player.',
      flow: [['GameService', 'svc'], ['All stations inactive', 'svc'], ['Welcome screen', 'hw']]
    }
  };

  /* Chef Gobbles' introduction, as shown on the kitchen display */
  GGG.DIALOGUE = [
    'Ahh.. Gorbon Gabsey sent me a new chef? Good gravy... Well, let\'s see what you can do!',
    'Today, we\'ll be making... PUMPKIN PIE!',
    'I\'ll show you hints for each step, but don\'t expect me to hold your wing.',
    'Now, let\'s get cooking! Chop chop!'
  ];
})();
