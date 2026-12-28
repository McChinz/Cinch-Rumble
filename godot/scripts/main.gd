extends Node3D
## Hold viewer: pick two wrestlers and a hold, watch the transition, orbit the camera.

var roster: Array = []
var ring: Array[Wrestler] = []
var pick := [5, 7]
var hold := 0
var step := 0
var step_t := 0.0
var time := 0.0
var origin := Vector3.ZERO
var strain := .9
var cam_yaw := 0.0
var cam_off := Vector2.ZERO
var cam_dist := 3.0
var cam_pitch := .3
var cam_at := Vector3(0, .8, 0)
var camera := Camera3D.new()
var arena_mat := ShaderMaterial.new()
var crowd_mat := ShaderMaterial.new()
var ui := {}
var env := Environment.new()
var key := DirectionalLight3D.new()
var _drag := false

func _ready() -> void:
	Actor.load_poses()
	roster = JSON.parse_string(FileAccess.get_file_as_string("res://data/roster.json"))
	_build_arena()
	_build_ui()
	_spawn()
	start(11)
	snap_camera()
	if "--test" in OS.get_cmdline_user_args():
		add_child(load("res://scripts/self_test.gd").new())

func _build_arena() -> void:
	arena_mat.shader = preload("res://shaders/arena.gdshader")
	arena_mat.set_shader_parameter("mat_tex", preload("res://data/mat.png"))
	arena_mat.set_shader_parameter("screen_tex", preload("res://data/screen.png"))
	var a := MeshInstance3D.new()
	a.mesh = Bake.arena()
	a.material_override = arena_mat
	a.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(a)
	crowd_mat.shader = preload("res://shaders/crowd.gdshader")
	crowd_mat.set_shader_parameter("atlas", preload("res://data/crowd_atlas.png"))
	var c := MultiMeshInstance3D.new()
	c.multimesh = Bake.crowd()
	c.material_override = crowd_mat
	c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(c)
	var b := MeshInstance3D.new()
	var bm := ShaderMaterial.new()
	bm.shader = preload("res://shaders/beams.gdshader")
	b.mesh = Bake.beams()
	b.material_override = bm
	b.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(b)
	key.look_at_from_position(Vector3(.28, 1, .34), Vector3.ZERO)
	key.light_color = Color(1, .95, .94)
	key.light_energy = 1.13
	key.shadow_enabled = true
	key.shadow_bias = .035
	key.shadow_normal_bias = 1.2
	key.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	key.directional_shadow_max_distance = 9
	add_child(key)
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(.008, .006, .014)
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = .8
	env.tonemap_white = 6.0
	env.glow_enabled = true
	env.glow_intensity = .14
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.5
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.05
	env.adjustment_saturation = 1.04
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	camera.fov = rad_to_deg(.66)
	camera.near = .08
	camera.far = 60
	add_child(camera)
	camera.make_current()

func _spawn() -> void:
	for r in ring:
		r.queue_free()
	ring.clear()
	for i in 2:
		var w := Wrestler.new(roster[pick[i]], i)
		add_child(w)
		ring.append(w)
	start(hold)

func start(i: int) -> void:
	hold = wrapi(i, 0, Holds.LIST.size())
	step = 0
	step_t = 0
	origin = Vector3.ZERO
	for w in ring:
		w.actor.cur = {}
		w.actor.pose_name = ""
		w.actor.grip = 0.0
		w.actor.o = Vector3.ZERO
		w.actor.rig.tail_p = []
	_enter()
	_labels()

func _enter() -> void:
	var s: Array = Holds.LIST[hold].steps[step]
	# holds started from underneath swap who is on top for the setup poses
	var swap := false
	for x: Array in Holds.LIST[hold].steps:
		if x[0] in Holds.FROM_BOTTOM and s[0] not in Holds.FROM_BOTTOM:
			swap = true
	ring[0].actor.play(s[0], "d" if swap else "a", s[1])
	ring[1].actor.play(s[0], "a" if swap else "d", s[1])

func advance(dt: float) -> void:
	time += dt
	step_t += dt
	var H: Dictionary = Holds.LIST[hold]
	var s: Array = H.steps[step]
	if step < H.steps.size() - 1 and step_t > s[1] + s[2]:
		step += 1
		step_t = 0
		if H.has("shift") and step == H.steps.size() - 1:
			origin += Vector3(H.shift[0], H.shift[1], H.shift[2])
			for w in ring:
				w.actor.o = origin
		_enter()
	var last: bool = step == H.steps.size() - 1
	for i in 2:
		var a := ring[i].actor
		var want := (strain if H.kind == "Submission" and last else .35) * (1.0 if i else .8)
		a.shake = lerpf(a.shake, want, clampf(dt * 3, 0, 1))
		a.grip = lerpf(a.grip, float(s[3]) if s.size() > 3 else (1.0 if last else 0.0), clampf(dt * 2.2, 0, 1))
		a.red = lerpf(a.red, .7 if i == 1 and H.kind == "Submission" and last else .1, clampf(dt, 0, 1))
	Actor.animate(ring[0].actor, ring[1].actor, dt, time)

func sync() -> void:
	var occ: Array[Vector4] = ring[0].actor.rig.spheres() + ring[1].actor.rig.spheres()
	for w in ring:
		w.sync(occ)
	arena_mat.set_shader_parameter("uOcc", occ)

func snap_camera() -> void:
	for i in 60:
		_camera(.1)

func _camera(dt: float) -> void:
	var c: Array = Holds.LIST[hold].cam
	var a := ring[0].actor.rig
	var d := ring[1].actor.rig
	var m := (a.w[0] + a.w[2] + d.w[0] + d.w[2]) / 4
	m.y = maxf(c[3], m.y * .95) if Holds.LIST[hold].kind == "Throw" else c[3]
	var k := clampf(dt * 3, 0, 1)
	cam_yaw = lerp_angle(cam_yaw, c[0] + sin(time * .3) * .2, clampf(dt * 1.9, 0, 1))
	var tall := 1.0 if get_viewport().get_visible_rect().size.aspect() > 1.2 else 1.5
	cam_dist = lerpf(cam_dist, c[1] * tall, k)
	cam_pitch = lerpf(cam_pitch, c[2], k)
	cam_at = cam_at.lerp(m, k)
	var y := cam_yaw + cam_off.x
	var p := clampf(cam_pitch + cam_off.y, .03, 1.45)
	camera.look_at_from_position(cam_at + Vector3(sin(y) * cos(p), sin(p), cos(y) * cos(p)) * cam_dist, cam_at)

func _process(dt: float) -> void:
	if get_node_or_null("SelfTest"):
		return
	dt = minf(dt, .05)
	var st := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y))
	if st.length() > .2:
		cam_off += st * dt * 2.2
		cam_off.y = clampf(cam_off.y, -.6, 1.1)
	advance(dt)
	sync()
	_camera(dt)
	ui.fps.text = "%d fps" % Engine.get_frames_per_second()

# ---- input: Nintendo layout, A confirms
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventJoypadButton and e.pressed:
		match e.button_index:
			JOY_BUTTON_A: start(hold)
			JOY_BUTTON_B: cam_off = Vector2.ZERO
			JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_DPAD_UP: start(hold - 1)
			JOY_BUTTON_RIGHT_SHOULDER, JOY_BUTTON_DPAD_DOWN: start(hold + 1)
			JOY_BUTTON_DPAD_LEFT: change(0)
			JOY_BUTTON_DPAD_RIGHT: change(1)
	elif e is InputEventScreenDrag or (e is InputEventMouseMotion and e.button_mask & 1):
		cam_off += Vector2(-e.relative.x, e.relative.y) * .005
		cam_off.y = clampf(cam_off.y, -.6, 1.1)

func change(i: int) -> void:
	pick[i] = (pick[i] + 1) % roster.size()
	if pick[0] == pick[1]:
		pick[i] = (pick[i] + 1) % roster.size()
	_spawn()

func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var root := MarginContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for m in ["left", "right"]:
		root.add_theme_constant_override("margin_" + m, 34)
	for m in ["top", "bottom"]:
		root.add_theme_constant_override("margin_" + m, 22)
	# screen finish: vignette, a violet tint in the shadows, and a dark edge behind the text
	for code: String in [
			"shader_type canvas_item;render_mode blend_mul,unshaded;void fragment(){vec2 q=UV-0.5;float t=smoothstep(0.42,0.0,UV.x)*smoothstep(0.3,0.05,UV.y);COLOR=vec4(vec3(pow(1.0-dot(q,q)*0.9,0.4545)*(1.0-0.6*t)),1.0);}",
			"shader_type canvas_item;render_mode blend_add,unshaded;void fragment(){COLOR=vec4(0.022,0.004,0.040,1.0);}"]:
		var c := ColorRect.new()
		c.set_anchors_preset(Control.PRESET_FULL_RECT)
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var m := ShaderMaterial.new()
		m.shader = Shader.new()
		m.shader.code = code
		c.material = m
		layer.add_child(c)
	layer.add_child(root)
	ui.root = root
	var col := VBoxContainer.new()
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(col)
	ui.kind = _label(col, 22, Color("f2b632"))
	ui.name = _label(col, 48, Color("efe9da"))
	ui.who = _label(col, 24, Color("d9d3c5"))
	var gap := Control.new()
	gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(gap)
	ui.fps = _label(col, 18, Color("a9a392"))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	col.add_child(row)
	for b: Array in [["L  Previous", func() -> void: start(hold - 1)], ["A  Replay", func() -> void: start(hold)], ["R  Next", func() -> void: start(hold + 1)], ["Left  Attacker", func() -> void: change(0)], ["Right  Defender", func() -> void: change(1)]]:
		var btn := Button.new()
		btn.text = b[0]
		btn.focus_mode = Control.FOCUS_NONE
		btn.custom_minimum_size = Vector2(170, 58)
		btn.add_theme_font_size_override("font_size", 22)
		btn.pressed.connect(b[1])
		row.add_child(btn)

func _label(p: Control, size: int, c: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", c)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, .8))
	l.add_theme_constant_override("outline_size", 6)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(l)
	return l

func _labels() -> void:
	var H: Dictionary = Holds.LIST[hold]
	ui.kind.text = "%s %d of %d" % [H.kind, hold + 1, Holds.LIST.size()]
	if H.kind == "Submission" and H.name not in Holds.FINISHED:
		ui.kind.text += "   PARTIALLY FINISHED" if H.name in Holds.PARTIAL else "   UNFINISHED"
	ui.name.text = H.name
	var n := func(i: int) -> String: return "%s (%s)" % [roster[pick[i]].name, roster[pick[i]].sex]
	ui.who.text = "%s on %s" % [n.call(0), n.call(1)]
