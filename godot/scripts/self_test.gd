extends Node
## Run by the build: checks the skeleton against the original game, then renders every hold.

const OUT := "user://shots/"
var main: Node

func _ready() -> void:
	name = "SelfTest"
	main = get_parent()
	DirAccess.make_dir_recursive_absolute(OUT)
	var worst := parity()
	if worst > .004:
		push_error("skeleton differs from the original by %.4f m" % worst)
		get_tree().quit(1)
		return
	await shots()
	print("SELF TEST OK")
	get_tree().quit(0)

func parity() -> float:
	var worst := 0.0
	var where := ""
	var cases: Array = JSON.parse_string(FileAccess.get_file_as_string("res://data/parity.json"))
	for c: Dictionary in cases:
		var A := Actor.new(main.roster[c.a])
		var D := Actor.new(main.roster[c.d])
		for f: Actor in [A, D]:
			f.o = Vector3(.2, 0, -.1)
			f.yaw = .7
			f.shake = .8
		A.play("guard", "a", .3)
		D.play("guard", "d", .3)
		var t := 0.0
		for i in 20:
			t += 1 / 30.0
			Actor.animate(A, D, 1 / 30.0, t)
		if c.pose != "guard":
			A.play(c.pose, "a", .4)
			D.play(c.pose, "d", .4)
		var n := 0
		for i in 24:
			t += 1 / 30.0
			Actor.animate(A, D, 1 / 30.0, t)
			if i == 5 or i == 23:
				for k in 2:
					var r: Rig = [A, D][k].rig
					for j in 17:
						var e := r.w[j].distance_to(Actor.v3(c.frames[n][k], j * 3))
						if e > worst:
							worst = e
							where = "%s side %d joint %d frame %d" % [c.pose, k, j, i]
				n += 1
	print("PARITY %d cases, worst joint error %.5f m (%s)" % [cases.size(), worst, where])
	return worst

func grab(file: String) -> void:
	main.sync()
	for i in 3:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_jpg(OUT + file + ".jpg", .9)

func shots() -> void:
	for h in Holds.LIST.size():
		main.pick = [[5, 7], [2, 0], [5, 2], [3, 6], [7, 4], [1, 5]][h % 6]
		main._spawn()
		main.start(h)
		for i in 200:
			main.advance(1 / 40.0)
		main.snap_camera()
		await grab("hold_%02d" % h)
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
		main.camera.fov = 18
		main.camera.look_at_from_position(hd + Vector3(.45, .03, 1.0), hd)
		await grab("face_%d" % i)
		main.camera.fov = rad_to_deg(.66)
