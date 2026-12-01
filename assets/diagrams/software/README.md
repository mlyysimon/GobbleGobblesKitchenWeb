# Software state diagrams

Five UML-style state diagrams for the Software Design page, drawn from the final firmware
(`ProjectSource/GameService.c`, `FridgeService.c`, `MixerService.c`, `OvenService.c`, `TreatService.c`,
plus `ES_Configure.h`, `EventCheckers.c` and the service headers).

| File | Service |
|---|---|
| `game.svg` | GameService (main game) |
| `fridge.svg` | FridgeService |
| `mixer.svg` | MixerService |
| `oven.svg` | OvenService |
| `treat.svg` | TreatService |

## Editing

The SVGs are generated. Edit `diagrams.py` (states, transitions, label text and positions), then run:

```sh
pip install pillow          # used only to measure text widths
python3 diagrams.py check   # writes all five SVGs and lists any overlapping labels/boxes
```

`statediagram.py` is the small renderer. It measures text with Liberation Sans (metric-compatible
with Arial) from `/usr/share/fonts/truetype/liberation/`; change `FONT_DIR` there if your fonts live elsewhere.

## Notation

- Filled black circle: initial pseudo-state
- Rounded rectangle: state; lines under the divider are internal transitions (`event [guard] / action`)
  or `entry / ...` and `do / ...` activities
- Dashed rounded region: composite state. A transition leaving the region's border applies to every state inside it
- Arrow labels: **bold** trigger and guard, italic grey note for where the event comes from,
  brown `/ action` lines for what happens during the transition
- Dashed arrows: reset broadcast `ES_MOVE_STATE(0)` from GameService
