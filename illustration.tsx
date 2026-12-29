import { Frame, Regalia, fabrics, skins } from "./party";
import { party } from "./adventure";
import { cables as cablesById } from "./cable";
import type { Exercise } from "./schema";
import { useId } from "react";

// Coordinates are drawn in a 240 × 220 artboard. Limb pairs run from far to near.
// Each pose uses a pelvis, shoulder centre, elbows/hands and knees/ankles.
type P = [number, number];
type Pair = [P, P, P, P];
type Pose = {
  hip: P;
  chest: P;
  arms: Pair;
  legs: Pair;
  kit: string;
  start: string;
  side?: boolean;
  back?: boolean;
  db?: number;
};
const feet: Pair = [
  [106, 160],
  [101, 202],
  [134, 160],
  [139, 202],
];
const stride: Pair = [
  [105, 160],
  [77, 194],
  [142, 158],
  [157, 201],
];
const arms: Pair = [
  [88, 91],
  [86, 128],
  [152, 91],
  [154, 128],
];
const seated: Pair = [
  [143, 138],
  [148, 190],
  [163, 143],
  [170, 196],
];
const cables =
  "Set the pulley and fasten the attachment before taking up slack.";
const walk = "Start at a comfortable pace, upright with relaxed arms.";
const flat =
  "Lie face up on a flat bench with both feet planted and weights above your chest.";
const stand =
  "Stand tall, ribs over hips, with a neutral grip and relaxed knees.";
const positions: Record<string, Pose> = {};
function pose(
  ids: string,
  start: string,
  kit: string,
  a: Pair = arms,
  l: Pair = feet,
  hip: P = [120, 118],
  chest: P = [120, 57],
  side = false,
  db = 0,
  back = false,
) {
  for (const id of ids.split(" "))
    positions[id] = {
      start,
      kit,
      arms: a,
      legs: l,
      hip,
      chest,
      side,
      db,
      back,
    };
}
pose(
  "farmer",
  stand + " Hold one dumbbell in each hand.",
  "carry",
  arms,
  stride,
  undefined,
  undefined,
  false,
  2,
);
pose(
  "dbcalf",
  "Stand hip-width apart on level ground with a dumbbell beside each thigh.",
  "hold",
  arms,
  [
    [106, 154],
    [101, 190],
    [134, 154],
    [139, 190],
  ],
  undefined,
  undefined,
  false,
  2,
);
pose(
  "hold",
  stand + " Set both weights beside you before picking them up.",
  "hold",
  arms,
  feet,
  undefined,
  undefined,
  false,
  2,
);
pose(
  "suitcase",
  stand + " Hold a single dumbbell on the working side.",
  "carry",
  [
    [81, 88],
    [73, 123],
    [153, 91],
    [166, 128],
  ],
  stride,
  undefined,
  undefined,
  false,
  1,
);
pose(
  "front",
  "Bring a light pair of dumbbells to the fronts of your shoulders.",
  "carry",
  [
    [83, 90],
    [91, 55],
    [157, 90],
    [149, 55],
  ],
  stride,
  undefined,
  undefined,
  false,
  2,
);
pose(
  "9",
  stand + " Begin with elbows beside your ribs and palms forward.",
  "",
  [
    [86, 92],
    [63, 67],
    [154, 92],
    [177, 67],
  ],
  feet,
  undefined,
  undefined,
  false,
  2,
);
pose(
  "13",
  "Sit on an upright bench, feet planted, weights beside your shoulders.",
  "seat",
  [
    [66, 86],
    [65, 51],
    [174, 86],
    [175, 51],
  ],
  [
    [89, 155],
    [85, 201],
    [151, 155],
    [155, 201],
  ],
  [120, 144],
  [120, 84],
  false,
  2,
);
pose(
  "5",
  "Grip one dumbbell securely with both hands overhead.",
  "overhead",
  [
    [103, 37],
    [118, 17],
    [137, 37],
    [122, 17],
  ],
  [
    [105, 164],
    [99, 203],
    [135, 164],
    [141, 203],
  ],
  [120, 127],
  [120, 69],
);
pose(
  "1 4",
  flat,
  "bench",
  [
    [78, 91],
    [80, 55],
    [59, 96],
    [57, 60],
  ],
  seated,
  [119, 122],
  [61, 122],
  true,
  2,
);
pose(
  "2",
  "Set a low incline and plant both feet before raising the weights.",
  "inclineBench",
  [
    [89, 63],
    [90, 28],
    [63, 69],
    [61, 34],
  ],
  seated,
  [122, 125],
  [72, 92],
  true,
  2,
);
pose(
  "3",
  flat + " Keep a soft bend in your elbows.",
  "flyBench",
  [
    [64, 92],
    [31, 81],
    [176, 92],
    [209, 81],
  ],
  [
    [88, 164],
    [78, 203],
    [152, 164],
    [162, 203],
  ],
  [120, 149],
  [120, 89],
  false,
  2,
);
pose(
  "10",
  "Hold a single dumbbell by its upper end against your chest.",
  "goblet",
  [
    [117, 112],
    [135, 86],
    [112, 120],
    [137, 94],
  ],
  [
    [140, 136],
    [118, 200],
    [154, 144],
    [135, 203],
  ],
  [91, 141],
  [112, 84],
  true,
);
pose(
  "fly",
  cables + " Stand between two columns with arms open at chest level.",
  "fly",
  [
    [79, 80],
    [108, 92],
    [161, 80],
    [132, 92],
  ],
  stride,
);
pose(
  "triceps",
  cables + " Face a high pulley with elbows tucked and forearms bent.",
  "rope",
  [
    [130, 89],
    [158, 117],
    [102, 91],
    [132, 122],
  ],
  feet,
  [110, 118],
  [118, 58],
  true,
);
pose(
  "pulldown pulldown2",
  "Sit beneath the bar with thighs secured and take an even overhand grip.",
  "pulldown",
  [
    [72, 102],
    [58, 66],
    [168, 102],
    [182, 66],
  ],
  [
    [100, 149],
    [95, 200],
    [140, 149],
    [145, 200],
  ],
  [120, 143],
  [120, 82],
  false,
  0,
  true,
);
pose(
  "cablerow",
  "Sit facing the low pulley with feet braced and arms extended.",
  "row",
  [
    [82, 117],
    [116, 114],
    [57, 116],
    [94, 116],
  ],
  [
    [131, 124],
    [183, 146],
    [139, 137],
    [190, 158],
  ],
  [86, 146],
  [81, 85],
  true,
);
pose(
  "preach",
  "Sit at the angled pad with a single dumbbell and your upper arm supported.",
  "preach",
  [
    [135, 109],
    [160, 135],
    [116, 112],
    [138, 81],
  ],
  seated,
  [92, 143],
  [103, 82],
  true,
  1,
);
pose(
  "face",
  cables + " Take both rope ends at eye level.",
  "face",
  [
    [62, 69],
    [87, 44],
    [178, 69],
    [153, 44],
  ],
  stride,
  undefined,
  undefined,
  false,
  0,
  true,
);
pose(
  "lateral",
  cables + " Stand side-on to a low pulley, handle in the outer hand.",
  "lateral",
  [
    [84, 83],
    [68, 111],
    [179, 61],
    [214, 68],
  ],
  feet,
);
pose(
  "jammer",
  "Face the two handles with a staggered stance. Begin with both handles near shoulder height.",
  "jammer",
  [
    [150, 65],
    [181, 48],
    [130, 71],
    [163, 53],
  ],
  [
    [125, 160],
    [137, 201],
    [79, 161],
    [51, 200],
  ],
  [95, 119],
  [112, 61],
  true,
);
pose(
  "jammer-one",
  "Take one handle at shoulder height and brace in a staggered stance.",
  "jammer",
  [
    [143, 85],
    [124, 110],
    [130, 71],
    [163, 53],
  ],
  [
    [125, 160],
    [137, 201],
    [79, 161],
    [51, 200],
  ],
  [95, 119],
  [112, 61],
  true,
);
pose(
  "legpress",
  "Sit against the angled back pad with both feet flat on the platform.",
  "press",
  [
    [91, 126],
    [121, 152],
    [53, 130],
    [84, 155],
  ],
  [
    [134, 91],
    [173, 65],
    [146, 103],
    [185, 77],
  ],
  [106, 143],
  [64, 99],
  true,
);
pose(
  "belt",
  "Fit the belt around your hips and stand astride the loading point, holding the support.",
  "belt",
  [
    [147, 102],
    [181, 83],
    [134, 111],
    [169, 94],
  ],
  [
    [139, 137],
    [121, 185],
    [147, 146],
    [132, 190],
  ],
  [92, 138],
  [109, 81],
  true,
);
pose(
  "legext",
  "Sit with knees aligned to the machine axis and the roller above your ankles.",
  "extension",
  [
    [110, 103],
    [119, 141],
    [68, 109],
    [93, 144],
  ],
  [
    [146, 132],
    [199, 119],
    [146, 145],
    [200, 135],
  ],
  [96, 140],
  [89, 79],
  true,
);
pose(
  "legcurl",
  "Lie face down, knees at the hinge and roller just above your heels.",
  "curl",
  [
    [56, 154],
    [26, 146],
    [55, 171],
    [24, 155],
  ],
  [
    [166, 127],
    [190, 78],
    [171, 142],
    [207, 98],
  ],
  [123, 121],
  [64, 137],
  true,
  0,
  true,
);
pose(
  "stepup",
  "Check that the aerobic step is low and stable. Place one whole foot on it, without weights.",
  "step",
  [
    [149, 90],
    [174, 69],
    [82, 93],
    [102, 122],
  ],
  [
    [102, 157],
    [89, 201],
    [154, 135],
    [168, 173],
  ],
  [118, 116],
  [126, 55],
  true,
);
pose(
  "push",
  "Grip the sled uprights with straight arms and a clear lane ahead.",
  "sled",
  [
    [158, 97],
    [187, 80],
    [141, 111],
    [174, 95],
  ],
  [
    [109, 160],
    [80, 195],
    [57, 166],
    [26, 197],
  ],
  [83, 133],
  [128, 93],
  true,
);
pose(
  "pallof",
  cables +
    " Stand perpendicular to the cable, starting with hands at the breastbone.",
  "pallof",
  [
    [158, 76],
    [191, 76],
    [155, 94],
    [188, 82],
  ],
  [
    [132, 157],
    [152, 201],
    [103, 161],
    [88, 202],
  ],
  [120, 119],
  [120, 58],
  true,
);
pose(
  "chop",
  cables +
    " Start sideways to the high pulley with both hands above one shoulder.",
  "chop",
  [
    [106, 91],
    [142, 112],
    [159, 90],
    [151, 115],
  ],
  [
    [96, 158],
    [74, 201],
    [151, 159],
    [161, 201],
  ],
);
pose(
  "bird",
  "Set hands under shoulders and knees under hips. Reach with opposite limbs.",
  "floor",
  [
    [162, 146],
    [162, 184],
    [189, 109],
    [225, 106],
  ],
  [
    [55, 107],
    [12, 100],
    [99, 158],
    [55, 177],
  ],
  [101, 113],
  [159, 111],
  true,
);
pose(
  "20",
  "Lie on your back with knees over hips and arms reaching upward.",
  "floor",
  [
    [75, 117],
    [77, 81],
    [49, 134],
    [12, 118],
  ],
  [
    [142, 100],
    [188, 102],
    [178, 147],
    [223, 158],
  ],
  [131, 155],
  [73, 155],
  true,
);
pose(
  "side",
  "Lie on one side with knees bent and supporting elbow under your shoulder.",
  "floor",
  [
    [60, 181],
    [101, 183],
    [94, 88],
    [116, 124],
  ],
  [
    [163, 169],
    [201, 148],
    [158, 179],
    [197, 158],
  ],
  [119, 143],
  [63, 126],
);
pose(
  "0 6 18 interval",
  walk,
  "tread",
  [
    [152, 89],
    [179, 72],
    [81, 88],
    [97, 117],
  ],
  [
    [106, 148],
    [70, 180],
    [148, 145],
    [166, 184],
  ],
  [118, 105],
  [119, 46],
  true,
);
pose(
  "incline",
  walk + " Raise the incline gradually.",
  "hill",
  [
    [149, 87],
    [175, 67],
    [78, 93],
    [99, 119],
  ],
  [
    [97, 150],
    [61, 186],
    [144, 135],
    [166, 166],
  ],
  [113, 103],
  [125, 45],
  true,
);
pose(
  "16",
  "Stand upright on the stairs and select a gentle pace.",
  "stairs",
  [
    [145, 88],
    [174, 69],
    [132, 98],
    [162, 78],
  ],
  [
    [109, 150],
    [96, 192],
    [151, 125],
    [168, 161],
  ],
  [116, 109],
  [120, 49],
  true,
);
pose(
  "7 recovery",
  walk + " Slow to an easy recovery walk.",
  "",
  [
    [157, 82],
    [177, 109],
    [80, 92],
    [108, 113],
  ],
  stride,
  undefined,
  undefined,
  true,
);
pose(
  "mobility",
  "Stand with feet wide and shoulders relaxed. Gently reach to the side.",
  "",
  [
    [65, 66],
    [47, 99],
    [119, 32],
    [86, 18],
  ],
  [
    [98, 163],
    [75, 203],
    [146, 164],
    [168, 203],
  ],
  [120, 122],
  [98, 65],
);

const hands: Pair = [
  [145, 144],
  [147, 180],
  [136, 149],
  [138, 182],
];
pose(
  "15",
  "Place palms just wider than shoulders. Extend both legs and brace on your toes.",
  "floor",
  hands,
  [
    [78, 151],
    [31, 165],
    [82, 159],
    [38, 172],
  ],
  [120, 143],
  [174, 129],
  true,
);
pose(
  "knee-push",
  "Kneel on padding and walk your hands forward until shoulders, hips and knees align.",
  "floor",
  hands,
  [
    [86, 170],
    [42, 143],
    [91, 180],
    [51, 155],
  ],
  [122, 143],
  [175, 126],
  true,
);
pose(
  "incline-push",
  "Place hands on a fixed, chest-high or lower support. Step back until your body is straight.",
  "support",
  [
    [176, 96],
    [198, 123],
    [160, 102],
    [186, 128],
  ],
  [
    [78, 138],
    [40, 164],
    [82, 146],
    [49, 173],
  ],
  [116, 118],
  [162, 80],
  true,
);
const forearms: Pair = [
  [167, 174],
  [206, 176],
  [159, 182],
  [197, 183],
];
pose(
  "12",
  "Lie face down and plant your forearms with elbows under shoulders. Extend the legs.",
  "floor",
  forearms,
  [
    [66, 153],
    [21, 168],
    [69, 160],
    [25, 174],
  ],
  [108, 146],
  [163, 132],
  true,
);
pose(
  "knee-plank",
  "Set elbows under shoulders and rest both knees on a mat.",
  "floor",
  forearms,
  [
    [66, 170],
    [24, 145],
    [71, 180],
    [29, 157],
  ],
  [108, 155],
  [163, 133],
  true,
);
pose(
  "side-full",
  "Lie on one side, elbow beneath the shoulder. Stack or stagger the feet.",
  "floor",
  [
    [61, 181],
    [101, 183],
    [94, 88],
    [116, 124],
  ],
  [
    [162, 154],
    [207, 170],
    [161, 166],
    [206, 179],
  ],
  [118, 145],
  [62, 126],
);
const bent: Pair = [
  [158, 120],
  [182, 172],
  [161, 130],
  [191, 179],
];
pose(
  "situp",
  "Lie on your back with knees bent and arms reaching forward.",
  "floor",
  [
    [124, 119],
    [158, 117],
    [112, 122],
    [149, 120],
  ],
  bent,
  [122, 173],
  [90, 124],
  true,
);
pose(
  "crunch",
  "Lie on your back with feet flat, chin relaxed and arms reaching toward your knees.",
  "floor",
  [
    [101, 130],
    [135, 126],
    [91, 138],
    [128, 129],
  ],
  bent,
  [125, 173],
  [71, 153],
  true,
);

const hug: Pair = [
  [82, 89],
  [101, 76],
  [158, 89],
  [139, 76],
];
pose(
  "ballcarry",
  "Wrap both arms around one light ball. Keep the lane clear and the ball below eye level.",
  "ball",
  hug,
  stride,
);
pose(
  "ballfront",
  "Hold one ball in both palms, slightly forward of the ribs. Keep elbows soft.",
  "ball",
  [
    [146, 94],
    [177, 89],
    [128, 97],
    [162, 97],
  ],
  [
    [122, 160],
    [86, 196],
    [151, 150],
    [172, 196],
  ],
  [113, 118],
  [117, 58],
  true,
);
pose(
  "ballsquat",
  "Stand with feet comfortably apart and a ball close to your chest.",
  "ball",
  [
    [145, 112],
    [154, 91],
    [141, 119],
    [150, 106],
  ],
  [
    [132, 149],
    [139, 196],
    [148, 154],
    [157, 201],
  ],
  [92, 151],
  [118, 94],
  true,
);
pose(
  "rotate",
  "Stand with soft knees, one ball near the ribs. Make room to turn your feet.",
  "ball",
  [
    [83, 94],
    [122, 81],
    [164, 92],
    [164, 75],
  ],
  [
    [91, 158],
    [76, 201],
    [146, 161],
    [169, 202],
  ],
  [120, 118],
  [130, 57],
);
pose(
  "ballchop",
  "Raise a light ball beside one shoulder. Keep both hands on it throughout the diagonal.",
  "ball",
  [
    [86, 85],
    [123, 109],
    [175, 82],
    [163, 111],
  ],
  [
    [90, 158],
    [72, 201],
    [148, 160],
    [165, 202],
  ],
  [120, 118],
  [125, 60],
);
pose(
  "ballmarch",
  "Stand tall with the ball hugged to the chest. Shift onto one leg and lift the opposite knee only as high as comfortable.",
  "ball",
  hug,
  [
    [106, 161],
    [105, 201],
    [169, 119],
    [174, 163],
  ],
);
const ballCenters: Record<string, P> = {
  ballcarry: [120, 76],
  ballfront: [169, 78],
  ballsquat: [151, 90],
  rotate: [143, 75],
  ballchop: [143, 109],
  ballmarch: [120, 76],
};
function medicineBall([x, y]: P) {
  return (
    <g
      transform={"translate(" + x + " " + y + ")"}
      stroke="#bfcbd3"
      strokeWidth="1.5"
    >
      <circle r="20" fill="#374859" />
      <path
        d="M-17 -10 Q0 3 17 10 M-10 17 Q-1 0 10 -17 M-20 -1 Q-5 2 -3 19 M3 -19 Q6 -2 20 1"
        fill="none"
      />
      <ellipse
        cx="-6"
        cy="-10"
        rx="7"
        ry="4"
        fill="#fff"
        opacity=".16"
        stroke="none"
      />
    </g>
  );
}

// Original HD1900 poses. Coordinates follow the movement endpoints, not the manual artwork.
function hd(
  id: string,
  a: Pair,
  l = feet,
  h: P = [120, 118],
  t: P = [120, 57],
  side = true,
) {
  const c = cablesById[id];
  pose(
    id,
    c.start,
    "hd-" + id,
    a,
    l,
    h,
    t,
    side,
    0,
    ["rear", "bent", "onerow", "vrow", "straight", "clat", "vlat"].includes(id),
  );
}
const support: Pair = [
  [60, 92],
  [25, 88],
  [66, 101],
  [25, 97],
];
const lean: P = [137, 119],
  reach: P = [91, 79];
const squat: Pair = [
  [105, 153],
  [101, 201],
  [121, 157],
  [119, 202],
];
const floorPull: Pair = [
  [91, 165],
  [50, 199],
  [100, 174],
  [63, 204],
];
hd("frontdel", [
  [119, 94],
  [115, 128],
  [151, 60],
  [188, 61],
]);
hd(
  "clat",
  [
    [104, 128],
    [77, 94],
    [133, 124],
    [120, 90],
  ],
  floorPull,
  [149, 193],
  [138, 130],
);
hd(
  "cext",
  [
    [166, 47],
    [201, 31],
    [152, 39],
    [188, 24],
  ],
  stride,
  [120, 118],
  [137, 59],
);
hd(
  "upright",
  [
    [66, 58],
    [99, 81],
    [175, 58],
    [141, 81],
  ],
  feet,
  undefined,
  undefined,
  false,
);
hd("cablecurl", [
  [120, 96],
  [91, 69],
  [105, 96],
  [79, 66],
]);
hd(
  "bent",
  [
    [130, 78],
    [109, 113],
    [119, 69],
    [99, 107],
  ],
  feet,
  lean,
  reach,
);
hd(
  "cpress",
  [
    [160, 63],
    [196, 61],
    [146, 69],
    [182, 67],
  ],
  stride,
);
hd(
  "rear",
  [
    [85, 93],
    [88, 126],
    [181, 57],
    [216, 54],
  ],
  feet,
  undefined,
  undefined,
  false,
);
hd(
  "cshoulder",
  [
    [155, 36],
    [183, 9],
    [139, 34],
    [165, 9],
  ],
  stride,
);
hd(
  "glutekick",
  support,
  [
    [121, 160],
    [112, 201],
    [176, 125],
    [216, 140],
  ],
  lean,
  reach,
);
hd(
  "hack",
  [
    [135, 121],
    [117, 153],
    [120, 121],
    [104, 154],
  ],
  [
    [160, 152],
    [154, 202],
    [151, 158],
    [139, 201],
  ],
  [115, 150],
  [129, 91],
);
hd(
  "donkey",
  support,
  [
    [125, 159],
    [116, 202],
    [177, 136],
    [211, 157],
  ],
  lean,
  reach,
);
hd(
  "toe",
  [
    [119, 90],
    [105, 124],
    [103, 90],
    [90, 124],
  ],
  [
    [115, 153],
    [113, 193],
    [127, 153],
    [126, 193],
  ],
  [120, 109],
  [120, 49],
);
hd(
  "ccurl",
  support,
  [
    [125, 160],
    [115, 201],
    [155, 156],
    [193, 137],
  ],
  lean,
  reach,
);
hd(
  "cdead",
  [
    [119, 118],
    [99, 150],
    [102, 119],
    [83, 150],
  ],
  squat,
  [149, 142],
  [111, 96],
);
hd(
  "abduct",
  [
    [62, 78],
    [25, 79],
    [155, 89],
    [160, 125],
  ],
  [
    [107, 160],
    [106, 203],
    [159, 150],
    [186, 185],
  ],
  undefined,
  undefined,
  false,
);
hd(
  "adduct",
  [
    [62, 78],
    [25, 79],
    [155, 89],
    [160, 125],
  ],
  [
    [124, 160],
    [152, 198],
    [137, 161],
    [138, 202],
  ],
  undefined,
  undefined,
  false,
);
hd(
  "turn",
  [
    [135, 62],
    [171, 59],
    [175, 63],
    [207, 59],
  ],
  stride,
  undefined,
  undefined,
  false,
);
hd(
  "morning",
  [
    [93, 116],
    [86, 81],
    [77, 111],
    [77, 77],
  ],
  feet,
  lean,
  reach,
);
hd(
  "clunge",
  [
    [156, 129],
    [161, 96],
    [138, 131],
    [147, 100],
  ],
  [
    [115, 184],
    [73, 194],
    [184, 155],
    [189, 202],
  ],
  [144, 151],
  [151, 91],
);
hd(
  "bend",
  [
    [102, 94],
    [95, 128],
    [165, 93],
    [157, 128],
  ],
  feet,
  undefined,
  [140, 61],
  false,
);
hd(
  "liftchop",
  [
    [133, 49],
    [165, 27],
    [175, 44],
    [185, 17],
  ],
  stride,
  undefined,
  undefined,
  false,
);
hd(
  "onerow",
  [
    [96, 76],
    [65, 88],
    [135, 87],
    [99, 81],
  ],
  stride,
);
hd(
  "onepress",
  [
    [128, 92],
    [131, 126],
    [146, 64],
    [182, 62],
  ],
  stride,
);
hd(
  "through",
  [
    [135, 90],
    [122, 124],
    [115, 91],
    [108, 125],
  ],
  stride,
);
hd(
  "vrow",
  [
    [140, 92],
    [106, 80],
    [125, 99],
    [96, 86],
  ],
  stride,
);
hd(
  "vlat",
  [
    [119, 146],
    [100, 115],
    [107, 143],
    [94, 110],
  ],
  floorPull,
  [149, 193],
  [138, 130],
);
hd(
  "straight",
  [
    [120, 101],
    [111, 136],
    [102, 103],
    [96, 136],
  ],
  feet,
  [139, 122],
  [108, 69],
);
hd(
  "csquat",
  [
    [105, 135],
    [90, 101],
    [95, 132],
    [82, 99],
  ],
  squat,
  [146, 148],
  [119, 94],
);
hd(
  "anti",
  [
    [95, 75],
    [60, 69],
    [78, 67],
    [48, 64],
  ],
  stride,
);

// Start and finish share the same training station and viewpoint.
const setupPoses: Record<string, Pose> = {};
const facing: Pair = [
  [88, 60],
  [54, 68],
  [76, 59],
  [44, 70],
];
const away: Pair = [
  [116, 84],
  [139, 64],
  [102, 85],
  [125, 63],
];
const chestGrip: Pair = [
  [94, 84],
  [118, 68],
  [147, 84],
  [125, 68],
];
function initial(id: string, a: Pair, l?: Pair, h?: P, t?: P) {
  const p = positions[id];
  setupPoses[id] = {
    ...p,
    arms: a,
    legs: l ?? p.legs,
    hip: h ?? p.hip,
    chest: t ?? p.chest,
  };
}
initial("frontdel", arms);
initial("lateral", [
  [85, 88],
  [80, 124],
  [125, 91],
  [108, 122],
]);
initial("clat", [
  [113, 105],
  [82, 81],
  [104, 108],
  [95, 75],
]);
initial("cext", [
  [151, 31],
  [118, 49],
  [137, 26],
  [104, 44],
]);
initial("upright", arms);
initial("cablecurl", [
  [120, 93],
  [104, 129],
  [106, 92],
  [89, 126],
]);
initial("bent", [
  [78, 104],
  [52, 131],
  [66, 98],
  [40, 124],
]);
initial("triceps", [
  [122, 91],
  [92, 67],
  [105, 88],
  [78, 62],
]);
initial("cpress", away);
initial("rear", [
  [85, 93],
  [88, 126],
  [107, 58],
  [72, 60],
]);
initial("cshoulder", away);
initial("fly", [
  [66, 68],
  [32, 65],
  [174, 68],
  [208, 65],
]);
initial("glutekick", support, [
  [121, 160],
  [112, 201],
  [154, 159],
  [147, 200],
]);
initial(
  "hack",
  [
    [126, 90],
    [106, 123],
    [113, 89],
    [95, 122],
  ],
  feet,
  [120, 118],
  [120, 57],
);
initial("donkey", support, [
  [125, 159],
  [116, 202],
  [123, 154],
  [158, 173],
]);
initial(
  "toe",
  [
    [119, 99],
    [105, 133],
    [103, 99],
    [90, 133],
  ],
  feet,
  [120, 118],
  [120, 57],
);
initial("ccurl", support, [
  [125, 160],
  [115, 201],
  [155, 156],
  [149, 199],
]);
initial(
  "cdead",
  [
    [120, 93],
    [104, 129],
    [106, 92],
    [89, 126],
  ],
  feet,
  [120, 118],
  [120, 57],
);
initial("abduct", positions.abduct.arms, feet);
initial("adduct", positions.adduct.arms, [
  [85, 157],
  [64, 195],
  [137, 161],
  [138, 202],
]);
initial("turn", [
  [69, 62],
  [39, 65],
  [111, 61],
  [75, 65],
]);
initial(
  "morning",
  [
    [142, 91],
    [117, 58],
    [104, 91],
    [109, 58],
  ],
  feet,
  [120, 118],
  [120, 57],
);
initial("clunge", away, feet, [120, 118], [120, 57]);
initial("bend", arms, feet, [120, 118], [120, 57]);
initial("pallof", chestGrip);
initial("chop", [
  [66, 43],
  [39, 24],
  [110, 51],
  [78, 32],
]);
initial("liftchop", [
  [81, 86],
  [72, 116],
  [116, 87],
  [88, 115],
]);
initial("onerow", [
  [96, 76],
  [65, 88],
  [78, 65],
  [45, 72],
]);
initial("onepress", [
  [128, 92],
  [131, 126],
  [101, 86],
  [124, 63],
]);
initial(
  "through",
  [
    [139, 111],
    [125, 145],
    [125, 107],
    [113, 141],
  ],
  stride,
  [101, 126],
  [148, 88],
);
initial("face", [
  [101, 51],
  [133, 43],
  [175, 52],
  [203, 42],
]);
initial("vrow", facing);
initial("vlat", [
  [112, 104],
  [87, 81],
  [104, 103],
  [81, 78],
]);
initial("straight", [
  [84, 45],
  [55, 27],
  [70, 47],
  [41, 30],
]);
initial(
  "csquat",
  [
    [108, 88],
    [97, 57],
    [95, 89],
    [86, 57],
  ],
  feet,
  [120, 118],
  [120, 57],
);
initial("anti", away);

pose(
  "loop-apart",
  "Keep a light stretch between hands at chest height.",
  "apart",
  [
    [61, 59],
    [27, 60],
    [179, 59],
    [213, 60],
  ],
  feet,
  undefined,
  undefined,
  false,
  0,
  true,
);
pose(
  "loop-curl",
  "Secure the loop under both feet.",
  "curlband",
  positions["9"].arms,
);
pose(
  "loop-row",
  "Face a stable rated anchor.",
  "rowband",
  positions.vrow.arms,
  stride,
  undefined,
  undefined,
  true,
  0,
  true,
);
pose(
  "loop-extend",
  "Hold the loop behind you, one hand low.",
  "extendband",
  [
    [92, 94],
    [112, 126],
    [146, 29],
    [140, 6],
  ],
  stride,
  undefined,
  undefined,
  false,
  0,
  true,
);
pose("loop-warm", "Elbows tucked and bent.", "apart", [
  [89, 90],
  [57, 82],
  [151, 90],
  [183, 82],
]);
pose(
  "loop-bridge",
  "Start on your back with knees bent and loop over hips.",
  "bridgeband",
  [
    [85, 192],
    [120, 195],
    [96, 185],
    [128, 190],
  ],
  [
    [158, 150],
    [176, 191],
    [166, 155],
    [194, 192],
  ],
  [121, 158],
  [63, 182],
  true,
);
pose(
  "loop-stretch",
  "Sit tall with band around midfoot.",
  "footband",
  [
    [155, 134],
    [169, 162],
    [143, 138],
    [155, 168],
  ],
  [
    [151, 181],
    [193, 179],
    [157, 192],
    [202, 188],
  ],
  [112, 188],
  [119, 126],
  true,
);
export const illustrated = Object.keys(positions);
export const illustratedStarts = Object.keys(setupPoses);
export const starting = (id: string) =>
  positions[id]?.start ??
  "Check your stance and equipment setup before beginning.";
const steel = "#79848c",
  metal = "#bac5c9",
  ink = "#252a30",
  gold = "#eac581";
function equipment(p: Pose) {
  const [, b, , d] = p.arms;
  const path = (s: string, w = 6, color = steel) => (
    <path d={s} stroke={color} strokeWidth={w} fill="none" />
  );
  const wheel = (x: number, y: number, r = 12) => (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="#424b54"
        stroke={metal}
        strokeWidth={2}
      />
      <circle cx={x} cy={y} r={r * 0.32} fill={gold} />
    </g>
  );
  const post = (x: number) => (
    <g>
      {path("M" + x + " 209V19", 8)}
      {path("M" + x + " 90v99", 18, ink)}
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={"M" + (x - 7) + " " + (104 + i * 9) + "h14"}
          stroke={steel}
          strokeWidth={6}
        />
      ))}
      {wheel(x, 25, 8)}
      {wheel(x, 193, 7)}
    </g>
  );
  const pad = (s: string) => path(s, 15, "#596470");
  const line = (x: P, y: P) => path("M" + x + "L" + y, 2, gold);

  if (p.kit.startsWith("hd-")) {
    const id = p.kit.slice(3),
      c = cablesById[id],
      kit = c.attachments[0];
    const y = c.height === "Low" ? 195 : c.height === "High" ? 21 : 74;
    const single = [
      "onepress",
      "frontdel",
      "bend",
      "onerow",
      "rear",
      "clunge",
    ].includes(id);
    const end: P =
      kit === "ankle"
        ? p.legs[id === "adduct" ? 1 : 3]
        : single
          ? id === "bend"
            ? b
            : d
          : [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2];
    const pivot: P = [end[0] - 10, end[1] + (y - end[1]) * 0.09];
    return (
      <>
        {post(20)}
        {wheel(26, y, 8)}
        {line([26, y], c.pair ? b : pivot)}
        {c.pair && (
          <>
            {post(222)}
            {wheel(216, y, 8)}
            {line([216, y], d)}
          </>
        )}
        {kit === "ankle" ? (
          <>
            {line(pivot, end)}
            {path("M" + end + "h9", 9, ink)}
          </>
        ) : kit === "rope" || kit === "vbar" ? (
          path("M" + b + "L" + pivot + "L" + d, 4, kit === "rope" ? ink : metal)
        ) : kit === "bars" || kit === "longbar" ? (
          <>
            {line(pivot, end)}
            {path("M" + b + "L" + d, 5, metal)}
            {kit === "longbar" &&
              path("M" + b + "l-17 6M" + d + "l19 4", 5, metal)}
          </>
        ) : (
          <>
            {!c.pair && line(pivot, end)}
            {(c.pair ? [b, d] : [end]).map(([x, y]) => (
              <circle
                key={x + "-" + y}
                cx={x}
                cy={y}
                r="8"
                fill="none"
                stroke={metal}
                strokeWidth="3"
              />
            ))}
          </>
        )}
      </>
    );
  }
  const loop = (points: P[]) =>
    path("M" + points.join("L") + "Z", 3, "#60c19a");
  switch (p.kit) {
    case "apart":
    case "extendband":
      return loop([b, d, [b[0], b[1] + 4]]);
    case "curlband":
      return loop([b, p.legs[1], p.legs[3], d]);
    case "rowband":
      return (
        <>
          {post(19)}
          {loop([[20, 85], b, d])}
        </>
      );
    case "bridgeband":
      return loop([b, [121, 139], d]);
    case "footband":
      return loop([b, [206, 181], d]);
    case "seat":
      return (
        <>
          {path("M80 198H160M120 198V104")}
          {pad("M92 153H148M120 148V79")}
        </>
      );
    case "bench":
    case "inclineBench":
      return (
        <>
          {path("M23 197H151M47 197V127M129 197V137")}
          {pad(p.kit === "bench" ? "M15 140H142" : "M25 80L115 143H147")}
        </>
      );
    case "flyBench":
      return (
        <>
          {/* Overhead view down onto the bench. */}
          {path("M82 37H158M82 172H158M120 37V172", 9)}
          <rect
            x="96"
            y="35"
            width="48"
            height="144"
            rx="9"
            fill="#49515a"
            stroke={metal}
            strokeWidth="2"
          />
          {path("M97 132H143", 3, ink)}
        </>
      );
    case "fly":
      return (
        <>
          {post(16)}
          {post(224)}
          {line([16, 25], b)}
          {line([224, 25], d)}
        </>
      );
    case "rope":
      return (
        <>
          {post(214)}
          {line([214, 25], [158, 85])}
          {line([158, 85], b)}
          {line([158, 85], d)}
        </>
      );
    case "pulldown":
      return (
        <>
          {post(215)}
          {path("M215 24H120")}
          {wheel(120, 25, 8)}
          {line([120, 28], [120, 53])}
          {path("M47 72L80 53H160L193 72", 6, metal)}
          {pad("M90 156H150")}
          {path("M120 159V208H210")}
        </>
      );
    case "row":
      return (
        <>
          {post(219)}
          {path("M28 198H224M54 198V161M120 198V161M174 188L199 118")}
          {pad("M26 161H137")}
          {line([218, 154], b)}
          {line([218, 154], d)}
        </>
      );
    case "preach":
      return (
        <>
          {pad("M57 157H113M103 101L156 145")}
          {path("M41 208H179M77 208V160M138 208V133")}
        </>
      );
    case "face":
      return (
        <>
          {post(205)}
          {line([205, 25], [124, 25])}
          {line([124, 25], b)}
          {line([124, 25], d)}
        </>
      );
    case "lateral":
    case "pallof":
    case "chop":
      return (
        <>
          {post(23)}
          {line(
            [23, p.kit === "lateral" ? 193 : p.kit === "chop" ? 25 : 78],
            d,
          )}
        </>
      );
    case "jammer":
      return (
        <>
          {path(
            "M34 209H231M222 209V76H188M191 206L174 48L155 53M214 206L194 39L175 46",
            8,
          )}
          {path("M180 109h38M188 45l-29 10", 6, metal)}
          {wheel(198, 109, 23)}
          {wheel(192, 197)}
          {wheel(215, 197)}
        </>
      );
    case "press":
      return (
        <>
          {path("M8 196H228M61 193L225 29M31 135L77 183", 9)}
          {pad("M25 76L105 159H143")}
          {path("M144 16L221 96", 13, metal)}
          {wheel(206, 45, 21)}
        </>
      );
    case "belt":
      return (
        <>
          {path("M27 206H206M34 194H196M188 196V85L165 96M176 196V82H208")}
          {path("M96 143V196", 4, gold)}
          {wheel(81, 180, 13)}
        </>
      );
    case "extension":
      return (
        <>
          {post(33)}
          {pad("M66 53L86 152H156")}
          {path("M50 206H180M101 205V154M149 149L201 139", 8)}
          {wheel(145, 148, 10)}
          {wheel(200, 143, 13)}
        </>
      );
    case "curl":
      return (
        <>
          {path("M31 199H186M64 199V151M153 199V144L198 94")}
          {pad("M38 160L123 140L169 158")}
          {wheel(203, 95, 14)}
        </>
      );
    case "step":
      return (
        <>
          {path("M134 189H205", 12, metal)}
          {path("M144 201H197", 12, steel)}
        </>
      );
    case "sled":
      return (
        <>
          {path(
            "M128 205H225L234 196M176 204V69M189 204V63M208 205V130",
            7,
            metal,
          )}
          {[0, 1, 2].map((k) => (
            <rect
              key={k}
              x={186}
              y={164 + 11 * k}
              width="44"
              height="10"
              rx="3"
              fill="#454d55"
              stroke={metal}
            />
          ))}
        </>
      );
    case "tread":
    case "hill":
      return (
        <>
          {path(p.kit === "hill" ? "M18 201L212 163" : "M18 195H215", 15)}
          {path("M208 195L195 65H172M195 71L164 94H114")}
          {path("M171 46L195 58", 13, metal)}
        </>
      );
    case "stairs":
      return (
        <>
          {path("M49 204H135V172H202V141H228M216 204V52L136 92V159", 9)}
          {path("M179 46L215 55", 12, metal)}
        </>
      );
    case "support":
      return (
        <>
          {path("M9 190H232", 6)}
          {path("M182 188V137H223V188", 8)}
          {pad("M171 134H232")}
        </>
      );
    case "floor":
      return path("M9 190H232", 6);
    default:
      return null;
  }
}
export function Illustration({
  e,
  character = "",
  initial = false,
}: {
  e: Exercise;
  character?: string;
  initial?: boolean;
}) {
  const day = character ? party.indexOf(character) : 0;
  const uid = useId();
  const p = initial ? setupPoses[e.id] : positions[e.id];
  if (!p) return <span className="fallback">Text guide</span>;
  const { hip: h, chest: t, arms: a, legs: l, side, back } = p;
  const angle = (s: P, f: P) =>
    (Math.atan2(f[1] - s[1], f[0] - s[0]) * 180) / Math.PI;
  const length = (s: P, f: P) => Math.hypot(f[0] - s[0], f[1] - s[1]);
  const tilt = angle(h, t) + 90;
  const shift = (s: P, x: number): P => [
    s[0] + x * Math.cos((tilt * Math.PI) / 180),
    s[1] + x * Math.sin((tilt * Math.PI) / 180),
  ];
  const gray = "url(#" + uid + ")";
  const paint = (...muscles: string[]) =>
    muscles.includes(e.primary ?? "")
      ? "#ef4a43"
      : muscles.includes(e.secondary ?? "")
        ? "#f99a45"
        : gray;
  const joint = (pt: P, r: number) => (
    <circle cx={pt[0]} cy={pt[1]} r={r} fill={gray} />
  );
  function muscle(s: P, f: P, w: number, col: string, other: string) {
    return (
      <g
        transform={
          "translate(" +
          s +
          ") rotate(" +
          (angle(s, f) - 90) +
          ") scale(" +
          w / 10 +
          " " +
          length(s, f) / 40 +
          ")"
        }
      >
        <path
          fill={gray}
          d="M-6 -2Q-15 12 -6 31L-5 40Q0 44 5 40L7 29Q16 5 6 -2Z"
        />
        <path
          fill={col}
          d="M-5 -3C-13 9 -9 21 -4 32Q-1 38 1 35C5 25 8 11 3 1Q-1 -4 -5 -3"
        />
        <path fill={other} d="M3 0Q14 5 8 24L4 36L0 38Q6 13 3 0" />
        <path
          fill="none"
          stroke="#ffffff"
          opacity=".35"
          d="M-5 3Q-9 14 -4 24"
        />
      </g>
    );
  }
  function dumbbell(pt: P, deg = 0) {
    return (
      <g
        transform={"translate(" + pt + ") rotate(" + deg + ")"}
        fill="#56616a"
        stroke="#c2c9cc"
        strokeWidth="1.4"
      >
        <path d="M-18 0H18" strokeWidth="5" />
        {[-1, 1].map((n) => (
          <g key={n} transform={"scale(" + n + " 1)"}>
            <rect x="7" y="-11" width="7" height="22" rx="2" />
            <rect x="14" y="-8" width="5" height="16" rx="2" />
          </g>
        ))}
      </g>
    );
  }
  function arm(n: number) {
    const shoulder = shift(t, (side ? -8 : 23) * n),
      j = n === 1 ? 2 : 0,
      elbow = a[j],
      hand = a[j + 1];
    return (
      <g>
        {muscle(shoulder, elbow, 9, paint("Biceps"), paint("Triceps"))}
        {joint(elbow, 5)}
        {muscle(elbow, hand, 7, paint("Forearms", "Grip"), paint("Grip"))}
        <ellipse
          cx={shoulder[0]}
          cy={shoulder[1]}
          rx="10"
          ry="11"
          fill={paint("Shoulders")}
        />
        {p.db && (p.db === 2 || n === 1)
          ? dumbbell(hand, p.kit === "carry" || p.kit === "hold" ? 15 * n : 0)
          : null}
        {day > 0 && (
          <path
            d={
              "M" +
              hand +
              "L" +
              [
                hand[0] * 0.65 + elbow[0] * 0.35,
                hand[1] * 0.65 + elbow[1] * 0.35,
              ]
            }
            stroke={fabrics[day]}
            strokeWidth="11"
          />
        )}
        {day > 0 ? (
          <circle cx={hand[0]} cy={hand[1]} r="5.8" fill={skins[day]} />
        ) : (
          joint(hand, 5.8)
        )}
      </g>
    );
  }
  function leg(n: number) {
    const hip = shift(h, (side ? -6 : 10) * n),
      j = n === 1 ? 2 : 0,
      knee = l[j],
      heel = l[j + 1];
    return (
      <g>
        {muscle(
          hip,
          knee,
          13,
          paint("Quads", "Legs"),
          paint("Hamstrings", "Legs"),
        )}
        {joint(knee, 7)}
        {muscle(knee, heel, 8, paint("Calves", "Legs"), gray)}
        <g
          transform={
            "translate(" +
            heel +
            ") rotate(" +
            (angle(knee, heel) -
              90 +
              (e.id === "toe" || e.id === "dbcalf" ? 31 : 0)) +
            ") scale(" +
            (!side ? n : 1) +
            " 1)"
          }
        >
          <path fill="#697581" d="M-5 -3L5 -4Q9 1 17 3L18 7H-6Z" />
          <path d="M-6 7H18" stroke={metal} strokeWidth="2" />
        </g>
      </g>
    );
  }
  const torso = (
    <g
      transform={
        "translate(" +
        h +
        ") rotate(" +
        tilt +
        ") scale(" +
        (side ? 0.75 : 1) +
        " " +
        length(h, t) / 61 +
        ")"
      }
    >
      <path
        fill={gray}
        d="M-15 2L-17 -23Q-37 -55 -22 -66L-8 -72L-7 -85H7L9 -72L23 -66Q37 -55 17 -23L15 2Z"
      />
      {[-1, 1].map((n) => (
        <g key={n} transform={"scale(" + n + " 1)"}>
          <path
            fill={paint("Upper back", "Back")}
            d="M0 -59L6 -76Q9 -70 26 -65L20 -57Z"
          />
          <path
            fill={paint("Back", "Upper back")}
            d="M14 -53L27 -57Q27 -34 10 -16L7 -35Z"
          />
          {back ? (
            <>
              <path
                fill={paint("Back", "Upper back")}
                d="M1 -71L23 -61Q23 -49 1 -30Z"
              />
              <path fill={paint("Back")} d="M24 -52Q25 -30 6 -18L2 -30Z" />
              <path fill={gray} d="M2 -30Q9 -22 6 -5H1Z" />
            </>
          ) : (
            <>
              <path
                fill={paint("Chest")}
                d="M1 -60Q9 -66 24 -60L20 -46Q7 -39 1 -44Z"
              />
              <path
                fill={paint("Core")}
                d="M9 -39L19 -43L15 -28L14 -11L6 -3Z"
              />
              {[0, 1, 2, 3].map((k) => (
                <path
                  key={k}
                  transform={"translate(0 " + k * 8 + ")"}
                  fill={paint("Core")}
                  d="M1 -41Q6 -43 9 -39L8 -34L1 -33Z"
                />
              ))}
            </>
          )}
          <path
            fill={paint("Hips", "Hip flexors", "Glutes")}
            d="M-1 -3L17 -11Q29 6 13 14L0 9Z"
          />
        </g>
      ))}
      <path fill="#46505a" d="M-18 -10Q0 -6 18 -10L19 -4L0 8L-19 -4Z" />
      {day > 0 && <Regalia day={day} back={back} />}
      {p.kit === "belt" && (
        <path d="M-22 -12H22" stroke={gold} strokeWidth="7" />
      )}
      {!day && (
        <path
          fill={gray}
          d="M-8 -79Q-17 -100 0 -102Q16 -101 10 -84L6 -73L-2 -72Z"
        />
      )}
      {!day && (
        <path fill="#fff" opacity=".23" d="M-9 -89Q-7 -104 5 -99L-3 -95Z" />
      )}
    </g>
  );
  return (
    <svg
      data-pose={e.id}
      data-character={character || undefined}
      data-position={initial ? "start" : "finish"}
      viewBox={day ? "-8 -12 256 244" : "0 0 240 220"}
      role="img"
      aria-label={
        (character ? character + " · " : "") +
        (initial ? "Start · " : "") +
        e.name +
        " · " +
        e.primary +
        " primary, " +
        e.secondary +
        " secondary"
      }
      className="anatomy"
    >
      <defs>
        <linearGradient id={uid}>
          <stop stopColor="#859099" />
          <stop offset=".42" stopColor={day ? "#a7a6a4" : "#d0d5d8"} />
          <stop offset="1" stopColor="#89959f" />
        </linearGradient>
      </defs>
      {day > 0 && <Frame day={day} uid={uid} />}
      <ellipse
        cx="120"
        cy={p.kit === "floor" ? 192 : 208}
        rx="104"
        ry="5"
        fill="#0b0d10"
        opacity=".45"
      />
      <g strokeLinejoin="round" strokeLinecap="round">
        {equipment(p)}
      </g>
      <g stroke="#33383c" strokeWidth="1.1" strokeLinejoin="round">
        {leg(-1)}
        {leg(1)}
        {arm(-1)}
        {torso}
        {p.kit === "ball" && medicineBall(ballCenters[e.id])}
        {arm(1)}
        {p.kit === "ball" && joint(a[1], 5.8)}
        {p.kit === "overhead" && dumbbell([120, 16])}
        {p.kit === "goblet" && dumbbell([139, 90], 90)}
      </g>
    </svg>
  );
}
