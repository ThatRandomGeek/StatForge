# Guided training in The Functional Forge

Use Campaign to edit sets, repetitions and hold targets. Start with two sets of 8–12 push-ups, 10–15 sit-ups, 20–30 seconds for front planks and 15–20 seconds on each side for side planks. A two-set side plank target means two holds on the left and two on the right. Choose the side you actually worked. The app suggests the side with fewer completed holds.

| Day | Bodyweight work | Changes to make room in the default plan |
| --- | --- | --- |
| Sunday | Push-ups and front planks | One fly and one pushdown set, 10 minutes of finishing cardio |
| Monday | Sit-ups and side planks | One pulldown and one face pull set, both row sets retained |
| Tuesday | Front planks | Belt squat replaces leg press after sled pushes, six minutes of optional finishing cardio |
| Wednesday | Optional sit-ups, incline push-ups and front planks | Easy walk, controlled ball rotations and marching, dead bug, modified side plank and mobility |
| Thursday | Rest | Unchanged |
| Friday | Push-ups and sit-ups | One bilateral Jammer press and one lateral raise set, 10 minutes of finishing cardio |
| Saturday | One push-up set and one front plank in each round | Two rounds with sled pushes, farmer’s carries, low step-ups, Pallof presses, bear-hug carries and recovery, five minutes of optional cardio |

Treat an hour as an estimate. Keep 3–4 repetitions in reserve and stop holds before form changes. On Wednesday use shorter holds, an easier variation or a rest day. Substituting the modified side plank carries forward the remaining holds for each side. Skip any movement or finish early when needed.

For each hold, use **Start work** and **Stop** or enter the seconds manually. Check the duration and side before **Log time**. For gradual progression, try one extra controlled rep or a few extra seconds when comfortable. Change one thing at a time. Tap the illustration for easier and harder variations.

The summary reports bodyweight repetitions separately. These add zero pounds to lifting volume. Records compare exercise, gym, equipment, measurement and side. A set marked Needs practice, below three repetitions in reserve or above seven RPE stays in history without earning a bodyweight record. Blank effort fields are optional. Records reflect reported performance and do not assess technique.

## Illustration inventory

![Bodyweight guides with primary muscles in red and secondary muscles in orange](bodyweight.png)

| Stable exercise ID | Movement | Primary | Secondary |
| --- | --- | --- | --- |
| 15 | Standard push-up | Chest | Triceps |
| incline-push | Incline push-up | Chest | Triceps |
| knee-push | Modified knee push-up | Chest | Triceps |
| situp | Sit-up | Core | Hip flexors |
| crunch | Abdominal crunch | Core | Hip flexors |
| 12 | Front plank | Core | Shoulders |
| knee-plank | Modified front plank | Core | Shoulders |
| side-full | Side plank | Core | Shoulders |
| side | Modified side plank | Core | Shoulders |

These original inline SVG poses extend the StatForge renderer in illustration.tsx. Eight poses are new and the modified side plank has been revised. The image above is a contact sheet of the actual application artwork. No external image licenses or network requests are needed. No separate artwork license is granted. These are schematic guides without independent anatomical review.

![Six medicine ball exercises rendered by StatForge](medicine-ball.png)

The 42 existing exercise guides plus eight new bodyweight and six new medicine ball poses give 56 illustrated exercises. The six original medicine ball diagrams use the same inline SVG renderer and licensing terms. They are cached with the application bundle. Their IDs are `ballcarry`, `ballfront`, `ballsquat`, `rotate`, `ballchop` and `ballmarch`. Use one manageable ball. Record its marked weight only if known. Pivot the trailing foot during controlled rotations and avoid throwing the ball.
