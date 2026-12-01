"""
Editable sources for the five Software Design state diagrams.

Run:  python3 diagrams.py        -> writes game.svg, fridge.svg, mixer.svg, oven.svg, treat.svg
      python3 diagrams.py check  -> also prints any label/box overlaps found by statediagram.check()

Every state, event, timer, guard and value below was taken from the final firmware
(ME218AProject/ProjectSource/*Service.c and ProjectHeaders/*.h, ES_Configure.h).
Coordinates are in SVG pixels; edit them to move things around.
"""
import sys
from statediagram import Diagram


# ================================================================ MIXER  (MixerService.c)
def mixer():
    d = Diagram(940, 560, 'MixerService state machine')
    d.state('MIXER_INACTIVE', 430, 92, 'idle')
    d.state('MIXER_WAIT_START', 430, 282)
    d.state('MIXER_SPINNING', 430, 450, items=[('do', 'servo spinning (PWM 2000 µs)')])
    d.region('active', ['MIXER_WAIT_START', 'MIXER_SPINNING'], 'Mixer phase active', pad=24, extra=(40, 0, 82, 0))
    d.initial(430, 26, 'MIXER_INACTIVE')

    d.edge('MIXER_INACTIVE', 's', 'MIXER_WAIT_START', 'n',
           label=(445, 136, 'ES_MOVE_STATE(MIXER_WAIT_START)', [], 'posted by GameService after the fridge phase'))
    d.edge('MIXER_WAIT_START', 's', 'MIXER_SPINNING', 'n',
           label=(445, 324, 'ES_BUTTON [BUTTON_MIXER]', ['servo PWM 2000 µs (spin)', 'start MIXER_TIMER (5 s)']))
    # timeout: SPINNING east -> right -> up -> INACTIVE east
    d.edge('MIXER_SPINNING', 'e', 'MIXER_INACTIVE', 'e', via=[('x', 920), ('y', 92)],
           label=(670, 250, 'ES_TIMEOUT(MIXER_TIMER)', ['servo PWM 1500 µs (stop)', 'post ES_MOVE_STATE(GAME_OVEN)', '→ GameService']))
    # reset: region west -> left -> up -> INACTIVE west
    d.edge('active', 'w', 'MIXER_INACTIVE', 'w', via=[('x', 40), ('y', 92)], dashed=True,
           label=(52, 250, 'ES_MOVE_STATE(0)', ['servo PWM 1500 µs', 'stop MIXER_TIMER'], 'reset from GameService'))
    return d


# ================================================================ OVEN  (OvenService.c)
def oven():
    d = Diagram(960, 720, 'OvenService state machine')
    d.state('OVEN_INACTIVE', 150, 92, 'idle')
    d.state('OVEN_WAIT_START', 150, 262)
    d.state('OVEN_YELLOW', 150, 482, 'yellow')
    d.state('OVEN_GREEN', 485, 482, 'green')
    d.state('OVEN_RED', 820, 482, 'red')
    d.region('baking', ['OVEN_YELLOW', 'OVEN_GREEN', 'OVEN_RED'], 'Baking  (Kitchen LCD shows "Oven State: <phase>!")', pad=22, pad_top=86, style='inner')
    d.region('active', ['OVEN_WAIT_START', 'baking'], 'Oven phase active', pad=20)
    d.initial(150, 26, 'OVEN_INACTIVE')

    d.edge('OVEN_INACTIVE', 's', 'OVEN_WAIT_START', 'n',
           label=(165, 132, 'ES_MOVE_STATE(OVEN_WAIT_START)', [], 'posted by GameService after mixing'))
    d.edge('OVEN_WAIT_START', 's', 'OVEN_YELLOW', 'n',
           label=(165, 302, 'ES_BUTTON [BUTTON_OVEN]', ['start OVEN_TIMER (4 s)']))
    d.edge('OVEN_YELLOW', 'e', 'OVEN_GREEN', 'w',
           label=(320, 424, 'ES_TIMEOUT(OVEN_TIMER)', ['start OVEN_TIMER (2 s)'], None, 'middle'))
    d.edge('OVEN_GREEN', 'e', 'OVEN_RED', 'w',
           label=(653, 424, 'ES_TIMEOUT(OVEN_TIMER)', ['start OVEN_TIMER (4 s)'], None, 'middle'))
    # oven button in any baking phase -> StopOven()
    d.edge('baking', 's', 'OVEN_INACTIVE', 'w', via=[('y', 618), ('x', 24), ('y', 92)],
           label=(60, 628, 'ES_BUTTON [BUTTON_OVEN]', ['StopOven(): stop OVEN_TIMER', 'post ES_SCORE(phase score) → GameService'], 'in OVEN_YELLOW, OVEN_GREEN or OVEN_RED'))
    # red phase expires
    d.edge('OVEN_RED', 'e', 'OVEN_INACTIVE', 'e', via=[('x', 936), ('y', 80)], doff=-12,
           label=(540, 26, 'ES_TIMEOUT(OVEN_TIMER)', ['StopOven(): post ES_SCORE(200) → GameService'], 'while in OVEN_RED'))
    # reset broadcast
    d.edge('active', 'n', 'OVEN_INACTIVE', 'e', soff=150, via=[('y', 104)], doff=12, dashed=True,
           label=(440, 118, 'ES_MOVE_STATE(0)', ['stop OVEN_TIMER'], 'reset from GameService'))
    d.table(560, 612, 'ES_SCORE parameter (StopOven)', [('Stopped in OVEN_YELLOW', '2'), ('Stopped in OVEN_GREEN', '20'), ('Stopped in OVEN_RED, or RED timed out', '200')])
    return d


# ================================================================ TREAT  (TreatService.c)
def treat():
    d = Diagram(980, 720, 'TreatService state machine')
    step = [('ES_TIMEOUT(TREAT_STEP_TIMER) [steps remain]', ['', 'StepMove(): next interpolated pulse width', 'restart TREAT_STEP_TIMER (20 ms)'])]
    d.state('TREAT_IDLE', 250, 92, 'idle')
    d.state('TREAT_MOVING_TO_DROP', 250, 272, items=step)
    d.state('TREAT_PAUSED_AT_DROP', 250, 452, items=[('do', 'servo held at drop (500 µs)')])
    d.state('TREAT_MOVING_TO_LOAD', 250, 632, items=step)
    d.initial(250, 26, 'TREAT_IDLE')
    d.edge('TREAT_IDLE', 's', 'TREAT_MOVING_TO_DROP', 'n',
           label=(265, 128, 'ES_TREAT_DISPENSE', ['StartMove(500 µs, 1000 ms): 50 steps', 'start TREAT_STEP_TIMER (20 ms)'], 'from GameService when a treat is earned'))
    d.edge('TREAT_MOVING_TO_DROP', 's', 'TREAT_PAUSED_AT_DROP', 'n',
           label=(265, 338, 'ES_TIMEOUT(TREAT_STEP_TIMER) [final step]', ['StepMove() reaches 500 µs (drop)', 'start TREAT_PAUSE_TIMER (1 s)']))
    d.edge('TREAT_PAUSED_AT_DROP', 's', 'TREAT_MOVING_TO_LOAD', 'n',
           label=(265, 506, 'ES_TIMEOUT(TREAT_PAUSE_TIMER)', ['StartMove(1900 µs, 150 ms): 7 steps']))
    d.edge('TREAT_MOVING_TO_LOAD', 'e', 'TREAT_IDLE', 'e', via=[('x', 640), ('y', 92)],
           label=(655, 300, 'ES_TIMEOUT(TREAT_STEP_TIMER) [final step]', ['StepMove() reaches 1900 µs (load)']))
    d.note(655, 440, ['TreatService has no reset handler: it', 'ignores the ES_MOVE_STATE(0) broadcast,', 'so a dispense that has started always', 'finishes (about 2.1 s, inside', "GameService's 4 s RESULT_TIMER)."], title='Reset behaviour')
    return d


# ================================================================ FRIDGE  (FridgeService.c)
def fridge():
    d = Diagram(1000, 1290, 'FridgeService state machine')
    msg = 'start F_MESSAGE_TIMER (3.5 s)'
    restore = ('ES_TIMEOUT(F_MESSAGE_TIMER)', 'restore fridge hint')
    d.state('FRIDGE_INACTIVE', 250, 80, 'idle')
    d.state('FRIDGE_WAIT_OPEN', 250, 330)
    d.state('FRIDGE_SELECT_INGREDIENT', 250, 540, items=[
        ('ES_JOYSTICK', 'move highlight (2-column grid)'),
        ('ES_DOOR_CLOSED', ['warn "haven\'t selected any ingredients"', msg]),
        restore])
    d.state('FRIDGE_SELECT_QUANTITY', 700, 560, items=[
        ('ES_TIMEOUT(F_QUANTITY_TIMER)', ['', 'read joystick X → quantity and bar', '[moved ≥ 10 ADC counts] post ES_USER_ACTIVITY', 'restart F_QUANTITY_TIMER (50 ms)']),
        ('ES_DOOR_CLOSED', ['warn "How many did you need?"', msg]),
        restore])
    d.state('FRIDGE_CHOICE', 700, 880, items=[
        ('ES_JOYSTICK [UP / DOWN]', 'highlight Continue / Done'),
        ('ES_DOOR_CLOSED', ['warn "not quite done"', msg]),
        ('ES_BUTTON [ACTION, Done, nothing bought]', ['', 'warn "haven\'t selected any ingredients"', msg]),
        restore])
    d.state('FRIDGE_WAIT_CLOSE', 700, 1150, items=[('ES_TIMEOUT(F_MESSAGE_TIMER)', ['', 'warn "HEY, CLOSE THE FRIDGE!"'])])
    d.region('shopping', ['FRIDGE_WAIT_OPEN', 'FRIDGE_SELECT_INGREDIENT', 'FRIDGE_SELECT_QUANTITY', 'FRIDGE_CHOICE'], 'Shopping',
             items=[('ES_DOOR_OPEN, ES_DOOR_CLOSED', 'also post ES_USER_ACTIVITY → GameService')], pad=20, style='inner', text_dx=290)
    d.region('active', ['shopping', 'FRIDGE_WAIT_CLOSE'], 'Fridge phase active', pad=18)
    d.initial(250, 16, 'FRIDGE_INACTIVE')

    d.edge('FRIDGE_INACTIVE', 's', 'FRIDGE_WAIT_OPEN', 'n',
           label=(265, 112, 'ES_MOVE_STATE(FRIDGE_WAIT_OPEN)', ['clear purchases; FridgeDisplay_Init()', '[door already open] self-post ES_DOOR_OPEN'], 'from GameService after the intro'))
    d.edge('FRIDGE_WAIT_OPEN', 's', 'FRIDGE_SELECT_INGREDIENT', 'n', label=(265, 376, 'ES_DOOR_OPEN', []))
    d.edge('FRIDGE_SELECT_INGREDIENT', 'e', 'FRIDGE_SELECT_QUANTITY', 'n', soff=-40, via=[('x', 482), ('y', 440), ('x', 700)],
           label=(500, 374, 'ES_BUTTON [BUTTON_ACTION]', ['read joystick X; show quantity screen', 'start F_QUANTITY_TIMER (50 ms)']))
    d.edge('FRIDGE_SELECT_QUANTITY', 's', 'FRIDGE_CHOICE', 'n',
           label=(688, 662, 'ES_BUTTON [BUTTON_ACTION]', ['stop F_QUANTITY_TIMER', 'save quantity (0 removes the ingredient)', 'show Continue / Done (Done selected)'], None, 'end'))
    d.edge('FRIDGE_CHOICE', 'w', 'FRIDGE_SELECT_INGREDIENT', 's', via=[('x', 250)],
           label=(265, 812, 'ES_BUTTON [ACTION, Continue]', ['show ingredient grid']))
    d.edge('FRIDGE_CHOICE', 's', 'FRIDGE_WAIT_CLOSE', 'n',
           label=(688, 1032, 'ES_BUTTON [ACTION, Done, ≥ 1 bought]', ['post ES_SCORE(fridge score) → GameService', 'show close-door prompt; ' + msg, '[door already closed] self-post ES_DOOR_CLOSED'], None, 'end'))
    d.edge('FRIDGE_WAIT_CLOSE', 's', 'FRIDGE_INACTIVE', 'w', via=[('y', 1226), ('x', 14), ('y', 80)],
           label=(40, 1234, 'ES_DOOR_CLOSED', ['stop F_MESSAGE_TIMER; blank Fridge LCD', 'post ES_MOVE_STATE(GAME_MIXER) → GameService']))
    d.edge('active', 'n', 'FRIDGE_INACTIVE', 'e', soff=432, via=[('y', 92)], doff=12, dashed=True,
           label=(596, 108, 'ES_MOVE_STATE(0)', ['stop F_MESSAGE_TIMER, F_QUANTITY_TIMER', 'blank Fridge LCD'], 'reset from GameService'))
    return d

# ================================================================ GAME  (GameService.c)
def game():
    X = 280          # main column
    LX = X + 15      # labels for the main column
    d = Diagram(1030, 1380, 'GameService (main game) state machine')
    d.state('GAME_INIT', X, 80, 'idle', items=[('ES_INIT', 'draw welcome screen')])
    d.state('GAME_START', X, 300, items=[('ES_TIMEOUT(MESSAGE_TIMER) [introIndex < 4]', ['', 'show next intro message', 'restart MESSAGE_TIMER (3.5 s)'])])
    d.state('GAME_FRIDGE', X, 626, items=[('ES_SCORE', 'fridgeScore = param')])
    d.state('GAME_MIXER', X, 806)
    d.state('GAME_OVEN', X, 1004, items=[('ES_SCORE', ['', 'ovenScore = param', 'stop GAME_TIMER and INACTIVITY_TIMER', "show Chef's reaction; start MESSAGE_TIMER (3.5 s)"])])
    d.state('GAME_RESULTS', X, 1236, items=[('ES_TIMEOUT(MESSAGE_TIMER)', ['', 'score = fridgeScore + ovenScore; show result', '[score = 13 or 31] post ES_TREAT_DISPENSE → Treat', 'start RESULT_TIMER (4 s)'])])
    d.state('GAME_RESET', 846, 716, 'reset', entry=['', 'stop INACTIVITY_TIMER and GAME_TIMER', 'post ES_MOVE_STATE(0) to Fridge,', '  Mixer, Oven and Treat', 'start MESSAGE_TIMER (3.5 s)'])
    d.region('timed', ['GAME_FRIDGE', 'GAME_MIXER', 'GAME_OVEN'], 'Timed gameplay', style='inner', pad=20, extra=(0, 0, 130, 0), text_dx=200,
             items=[('ES_TIMEOUT(GAME_TIMER) [elapsed < 99 s]', ['', 'elapsed++; update GobbleWatch', 'restart GAME_TIMER (1 s)']),
                    ('ES_BUTTON, ES_JOYSTICK, ES_USER_ACTIVITY', ['', 'restart INACTIVITY_TIMER (20 s)'])])
    d.region('play', ['GAME_START', 'timed'], 'In play', pad=18)
    d.initial(X, 18, 'GAME_INIT')

    d.edge('GAME_INIT', 's', 'GAME_START', 'n',
           label=(LX, 128, 'ES_BUTTON [BUTTON_ACTION]', ['KitchenDisplay_Init()', 'start MESSAGE_TIMER (3.5 s)']))
    d.edge('GAME_START', 's', 'GAME_FRIDGE', 'n',
           label=(LX, 366, 'ES_TIMEOUT(MESSAGE_TIMER) [introIndex = 4]', ['show fridge hint and GobbleWatch', 'start GAME_TIMER (1 s), INACTIVITY_TIMER (20 s)', 'post ES_MOVE_STATE(FRIDGE_WAIT_OPEN)', '  → FridgeService']))
    d.edge('GAME_FRIDGE', 's', 'GAME_MIXER', 'n',
           label=(LX, 672, 'ES_MOVE_STATE(GAME_MIXER)', ['show mixer hint', 'post ES_MOVE_STATE(MIXER_WAIT_START)', '  → MixerService', 'restart INACTIVITY_TIMER (20 s)'], 'from FridgeService'))
    d.edge('GAME_MIXER', 's', 'GAME_OVEN', 'n',
           label=(LX, 838, 'ES_MOVE_STATE(GAME_OVEN)', ['show oven hint', 'post ES_MOVE_STATE(OVEN_WAIT_START)', '  → OvenService', 'restart INACTIVITY_TIMER (20 s)'], 'from MixerService'))
    d.edge('GAME_OVEN', 's', 'GAME_RESULTS', 'n',
           label=(LX, 1110, 'ES_TIMEOUT(MESSAGE_TIMER)', ['show "time to taste"', 'start MESSAGE_TIMER (3.5 s)']))
    d.edge('GAME_RESULTS', 's', 'GAME_INIT', 'w', via=[('y', 1326), ('x', 20), ('y', 80)],
           label=(40, 1334, 'ES_TIMEOUT(RESULT_TIMER)', ['ResetGame()']))
    # interruptions -> GAME_RESET (numbered; see the reset-trigger key)
    pr, tr = d.regions['play'], d.regions['timed']
    d.edge('play', 'e', 'GAME_RESET', 'n', soff=300 - pr['cy'], via=[('x', 846)])
    d.edge('timed', 'e', 'GAME_RESET', 'w', soff=716 - 16 - tr['cy'], doff=-16)
    d.edge('timed', 'e', 'GAME_RESET', 'w', soff=716 + 16 - tr['cy'], doff=16)
    d.label(pr['x1'] + 12, 278, '①', [])
    d.label(pr['x1'] + 12, 676, '②', [])
    d.label(pr['x1'] + 12, 735, '③', [])
    d.label(700, 812, '① ES_BUTTON [BUTTON_RESET]', ['show "Well, that was a hot mess..."'], 'any In-play state')
    d.label(700, 880, '② ES_TIMEOUT(INACTIVITY_TIMER)', ['show an inactivity message'], '20 s without input, Timed gameplay')
    d.label(700, 948, '③ ES_TIMEOUT(GAME_TIMER) [elapsed ≥ 99 s]', ['show "Even my grand-gobbler..."'], '100 s game limit, Timed gameplay')
    d.edge('GAME_RESET', 'e', 'GAME_INIT', 'e', via=[('x', 1012), ('y', 80)],
           label=(560, 14, 'ES_TIMEOUT(MESSAGE_TIMER)', ['ResetGame()'], 'after the reset message'))
    d.note(640, 112, ['stop all GameService timers', 'post ES_MOVE_STATE(0) to every subsystem', 'clear scores, intro index, GobbleWatch', 'post ES_INIT → welcome screen'], title='ResetGame()')
    return d




DIAGRAMS = {'game': game, 'fridge': fridge, 'mixer': mixer, 'oven': oven, 'treat': treat}

if __name__ == '__main__':
    for name, fn in DIAGRAMS.items():
        d = fn()
        open(f'{name}.svg', 'w').write(d.svg())
        probs = d.check()
        print(f'{name}.svg  {d.W}x{d.H}  states={len(d.states)}  problems={len(probs)}')
        if 'check' in sys.argv:
            for p in probs:
                print('   ', p)
