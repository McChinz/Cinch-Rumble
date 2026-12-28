class_name Holds
## Every move in the viewer. steps: [pose, blend seconds, hold seconds, grip 0-1 (how far it is cinched up)]. cam: [angle, distance, pitch, height].
## The viewer shows each submission as finished, partially finished (PARTIAL) or unfinished.

const LIST := [
	{name = "Collar tie-up", kind = "Position", steps = [["clinch", .5, 0]], cam = [1.57, 4.1, .17, .98]},
	{name = "Waistlock", kind = "Position", steps = [["clinch", .3, .5], ["rear", .6, 0]], cam = [1.1, 4.1, .17, .98]},
	{name = "Guard", kind = "Position", steps = [["guard", .6, 0]], cam = [1.15, 3.7, .42, .42]},
	{name = "Side control", kind = "Position", steps = [["guard", .3, .5], ["side", .65, 0]], cam = [-1.1, 3.7, .42, .42]},
	{name = "Full mount", kind = "Position", steps = [["side", .3, .5], ["mount", .65, 0]], cam = [.95, 3.7, .42, .42]},
	{name = "Back control", kind = "Position", steps = [["ride", .6, 0]], cam = [.95, 3.7, .42, .42]},
	{name = "Front headlock", kind = "Position", steps = [["turtle", .6, 0]], cam = [1.75, 3.7, .42, .42]},
	{name = "Suplex", kind = "Throw", steps = [["clinch", .3, .5], ["supLock", .42, 0.0], ["supLift", .62, 0.0], ["supFall", .42, 0.0], ["supLand", .2, .55], ["side", .95, 0]], shift = [-.3, 0, -1.75], cam = [1.35, 5.5, .16, .8]},
	{name = "Double leg", kind = "Throw", steps = [["clinch", .3, .5], ["dlShoot", .3, 0.0], ["dlLift", .45, 0.0], ["guard", .3, 0]], cam = [1.35, 4.8, .2, .7]},
	{name = "Mat return", kind = "Throw", steps = [["rear", .3, .5], ["rearLift", .42, 0.0], ["ride", .3, 0]], cam = [1.35, 4.8, .2, .7]},
	{name = "Guillotine choke", kind = "Submission", steps = [["clinch", .3, .4], ["guillotine", .6, 3.0, .5], ["guiDip", .24, 0.0, .5], ["guiJump", .3, 0.0, .5], ["guiHang", .42, 3.6, .5], ["guiStepA", .2, 0.0, .5], ["guiStepB", .18, 0.0, .5], ["guiStepC", .22, 0.0, .5], ["guiFall", .32, 0.0, .5], ["guiSeat", .24, 0, 1]], cam = [1.2, 3.6, .2, .72]},
	{name = "Figure four choke", kind = "Submission", steps = [["guard", .3, .4], ["triangle", .6, 0, 1]], cam = [-.6, 2.5, .5, .36]},
	{name = "Straight headscissor", kind = "Submission", steps = [["guard", .3, .3], ["triangle", .6, 3.4, 1], ["triOpen", .42, 0.0], ["triKick", .38, .06], ["scissor", .5, 3.8, .5], ["scFlat", .8, 0, 1]], cam = [-1.0, 2.85, .3, .52]},
	{name = "Side headscissor", kind = "Submission", steps = [["guard", .3, .5], ["triRoll", .55, .05, 0], ["sidescissor", .6, 3.0, .3], ["sideX", 1.0, 2.6, .6], ["sideX", .5, 0, 1]], cam = [-.95, 2.9, .42, .3]},
	{name = "Octopus bar", kind = "Submission", steps = [["guard", .3, .4], ["octopus", .6, 2.6, 0], ["octopus", .5, 2.6, .5], ["octopus", .5, 0, 1]], cam = [-1.75, 2.75, .5, .38]},
	{name = "Cross armbar", kind = "Submission", steps = [["mount", .3, .4], ["armbar", .6, 2.6, 0], ["armbar", .5, 2.6, .5], ["armbar", .5, 0, 1]], cam = [-.75, 2.55, .4, .36]},
	{name = "Americana", kind = "Submission", steps = [["side", .3, .4], ["americana", .6, 2.6, 0], ["americana", .5, 2.6, .5], ["americana", .5, 0, 1]], cam = [-1.15, 3.2, .36, .42]},
	{name = "Rear naked choke", kind = "Submission", steps = [["ride", .3, .4], ["rnc", .6, 2.6, 0], ["rnc", .5, 2.6, .5], ["rnc", .5, 0, 1]], cam = [.75, 3.2, .36, .42]},
	{name = "Boston crab", kind = "Submission", steps = [["ride", .3, .4], ["crab", .6, 2.6, 0], ["crab", .5, 2.6, .5], ["crab", .5, 0, 1]], cam = [1.95, 4.1, .26, .72]},
	{name = "Ankle lock", kind = "Submission", steps = [["guard", .3, .4], ["ankle", .6, 2.6, 0], ["ankle", .5, 2.6, .5], ["ankle", .5, 0, 1]], cam = [.8, 3.2, .36, .42]},
	{name = "Camel clutch", kind = "Submission", steps = [["ride", .3, .4], ["camel", .6, 2.6, 0], ["camel", .5, 2.6, .5], ["camel", .5, 0, 1]], cam = [.75, 3.2, .36, .42]},
	{name = "Mounted smother", kind = "Submission", steps = [["mount", .3, .5], ["smPin", .6, 3.4, 0], ["smWrap", .8, 3.6, .5], ["smLift", 1.2, 0, 1]], cam = [.95, 2.9, .4, .26]},
	{name = "Reverse headscissor", kind = "Submission", steps = [["mount", .3, .5], ["revTurn", .5, 0.05, 0], ["revscissor", .6, 5.0, 0], ["revTight", .9, 2.6, .5], ["revTight", .5, 0, 1]], cam = [1.45, 2.9, .34, .26]},
	{name = "Schoolgirl pin", kind = "Submission", steps = [["side", .3, .5], ["pinHigh", .8, 2.6, 0], ["pinClose", .8, 2.0, .5], ["pinClose", .5, 0, 1]], cam = [1.2, 3.1, .3, .4]},
]
const FINISHED: Array[String] = []
const PARTIAL: Array[String] = ["Figure four choke", "Straight headscissor", "Mounted smother", "Guillotine choke"]
## In these the bottom wrestler is the one attacking; the poses already put the attacker in slot "a".
const FROM_BOTTOM := ["triangle", "scFlat", "triOpen", "triKick", "scissor", "triRoll", "sidescissor", "sideX", "octopus"]
