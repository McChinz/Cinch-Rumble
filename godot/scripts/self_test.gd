extends Node
## Run by the build: checks the skeleton against the original game, then renders every hold.

const OUT := "user://shots/"
var main: Node
var bad := false
var ms: Array[float] = []

func _ready() -> void:
	name = "SelfTest"
	main = get_parent()
	DirAccess.make_dir_recursive_absolute(OUT)
	var worst := parity()
	if worst > .004:
		push_error("skeleton differs from the original by %.4f m" % worst)
	await shots()
	if worst > .004 or bad:
		get_tree().quit(1)
		return
	print("SELF TEST OK")
	get_tree().quit(0)

## Compares all joints with positions recorded from the original game, mid-blend and settled.
## A blend between two nearly opposite facings has no single shortest way round, so those
## mid-blend frames are listed but not judged; the settled hold always is.
func parity() -> float:
	var worst := 0.0
	var cases: Array = JSON.parse_string(FileAccess.get_file_as_string("res://data/parity.json"))
	for c: Dictionary in cases:
		var A := Actor.new(main.roster[c.a])
		var D := Actor.new(main.roster[c.d])
		for f: Actor in [A, D]:
			f.o = Vector3(.2, 0, -.1)
			f.yaw = .7
			f.shake = .8
			f.grip = c.get("g", 1.0)
		A.play("guard", "a", .3)
		D.play("guard", "d", .3)
		var t := 0.0
		for i in 20:
			t += 1 / 30.0
			Actor.animate(A, D, 1 / 30.0, t)
		if c.pose != "guard":
			A.play(c.pose, "a", .4)
			D.play(c.pose, "d", .4)
		var turn := 1.0
		for f: Actor in [A, D]:
			if f.from:
				turn = minf(turn, absf(f.from.q.dot(Quaternion(Vector3.UP, f.yaw) * Rig.look(Actor.v3(f.pose.u), Actor.v3(f.pose.f)))))
		var err := [0.0, 0.0]
		var at := ["", ""]
		var n := 0
		for i in 24:
			t += 1 / 30.0
			Actor.animate(A, D, 1 / 30.0, t)
			if i == 5 or i == 23:
				for k in 2:
					var r: Rig = [A, D][k].rig
					for j in 17:
						var e := r.w[j].distance_to(Actor.v3(c.frames[n][k], j * 3))
						if e > err[n]:
							err[n] = e
							at[n] = "side %d joint %d" % [k, j]
				n += 1
		var judged := turn > .05
		worst = maxf(worst, maxf(err[1], err[0] if judged else 0.0))
		if err[0] > .002 or err[1] > .002:
			print("  %s %d/%d: blend %.4f (%s) settled %.4f (%s) turn %.3f" % [c.pose, c.a, c.d, err[0], at[0], err[1], at[1], turn])
	print("PARITY %d cases, worst judged joint error %.5f m" % [cases.size(), worst])
	return worst

func grab(file: String, width := 0) -> void:
	main.sync()
	for i in 2:
		await RenderingServer.frame_post_draw
	var im := get_viewport().get_texture().get_image()
	if width:
		im.resize(width, width * im.get_height() / im.get_width(), Image.INTERPOLATE_LANCZOS)
	im.save_jpg(OUT + file + ".jpg", .9)

func shots() -> void:
	main.ui.root.hide()
	for i in 8:
		main.pick = [i, (i + 1) % 8]
		main._spawn()
		for k in 2:
			var a: Actor = main.ring[k].actor
			a.cur = {}
			a.play("stand", "a", .1)
			a.o = Vector3(0, 0, -9 * k)
			a.shake = 0
		for k in 60:
			Actor.animate(main.ring[0].actor, main.ring[1].actor, 1 / 30.0, k / 30.0)
		main.ring[0].actor.blink = 0
		var r: Rig = main.ring[0].actor.rig
		main.camera.look_at_from_position(Vector3(1.45, 1.15, 3.6), Vector3(0, .93 * r.s, 0))
		await grab("body_%d" % i)
		var hd := r.pt(4, Vector3(0, .09, 0))
		main.camera.fov = 14.5
		for k in 3: # front, three-quarter, side
			var y: float = [0.0, .6, 1.5][k]
			var f := r.q[4] * Vector3(0, 0, 1)
			y += atan2(f.x, f.z)
			main.camera.look_at_from_position(hd + Vector3(sin(y) * 1.05, .02, cos(y) * 1.05), hd)
			await grab("face_%d_%d" % [i, k])
		main.camera.fov = rad_to_deg(.66)
	main.ui.root.show()
	for h in Holds.LIST.size():
		main.pick = [[5, 7], [2, 0], [5, 2], [3, 6], [7, 4], [1, 5]][h % 6]
		main._spawn()
		main.start(h)
		var secs := 3.0
		for s: Array in Holds.LIST[h].steps:
			secs += s[1] + s[2]
		for i in int(secs * 40):
			main.advance(1 / 40.0)
		main.snap_camera()
		await grab("hold_%02d" % h)
		for w: Wrestler in main.ring:
			if w.actor.cloth:
				var far := w.actor.cloth.spread()
				ms.append(w.actor.cloth.cost)
				if far > .75:
					push_error("skirt went astray in %s: %.2f m" % [Holds.LIST[h].name, far])
					bad = true
	ms.sort()
	if ms:
		print("CLOTH %.2f ms typical, %.2f ms worst" % [ms[ms.size() / 2], ms[-1]])
	if "--films" in OS.get_cmdline_user_args():
		for c: Array in [[12, 5, 7, 5.6], [14, 5, 2, 4.6], [7, 2, 0, 5.4]]: # short films of three sequences
			main.pick = [c[1], c[2]]
			main._spawn()
			main.start(c[0])
			main.advance(.02)
			main.snap_camera()
			for i in int(c[3] * 15):
				for k in 2:
					main.advance(1 / 30.0)
					main._camera(1 / 30.0)
				await grab("film_%02d_%03d" % [c[0], i], 640)
