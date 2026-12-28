class_name Cloth
extends RefCounted
## A skirt as real fabric: a 32 x 7 sheet of points pinned to the waistband, falling under gravity and
## sliding over both wrestlers' bodies. It is solved on a worker thread; the mesh follows it in the shader.

const CN := 32
const COUNT := 224
const PASSES := 4

var rest: PackedVector3Array
var rig: Rig
var th := 0.0
var p := PackedVector3Array()
var q := PackedVector3Array()
var texture: ImageTexture
var drape := 0.0 # a light pull towards the feet, so the skirt stays down when its wearer is face down on top of someone
var tuck := 0.0 # the middle of the front and back gathers down between the thighs, so an open leg position stays covered
var _pull_down := Vector3.ZERO
var _tuck_to := PackedVector3Array()
var _tuck_w := PackedFloat32Array()
var cost := 0.0 # milliseconds the last update took
var _img := PackedFloat32Array()
var _ka: Array[PackedInt32Array] = []
var _kb: Array[PackedInt32Array] = []
var _kl: Array[PackedFloat32Array] = []
var _reach := PackedFloat32Array()
var _prev := {}
var _acc := 0.0
var _cold := true
var _task := -1

func _init(rest_points: PackedVector3Array, r: Rig, thigh: float) -> void:
	rest = rest_points
	rig = r
	th = .004 + (thigh - 1.36) * .05
	p.resize(COUNT)
	q.resize(COUNT)
	_img.resize(COUNT * 4)
	_reach.resize(COUNT)
	for k in 5: # 0 down, 1 round, 2 diagonal, 3 and 4 keep it from folding too sharply
		_ka.append(PackedInt32Array())
		_kb.append(PackedInt32Array())
		_kl.append(PackedFloat32Array())
	for j in 7:
		for i in CN:
			var a := _id(i, j)
			if j < 6:
				_link(0, a, _id(i, j + 1))
			if j:
				_link(1, a, _id(i + 1, j))
				_link(3, a, _id(i + 2, j))
				_reach[a] = _reach[_id(i, j - 1)] + rest[a].distance_to(rest[_id(i, j - 1)]) * rig.s * 1.03
			if j < 6:
				_link(2, a, _id(i + 1, j + 1))
				_link(2, a, _id(i - 1, j + 1))
			if j < 5:
				_link(4, a, _id(i, j + 2))
	texture = ImageTexture.create_from_image(Image.create_from_data(CN, 7, false, Image.FORMAT_RGBAF, _img.to_byte_array()))

static func _id(i: int, j: int) -> int:
	return j * CN + posmod(i, CN)

func _link(k: int, a: int, b: int) -> void:
	_ka[k].append(a)
	_kb[k].append(b)
	_kl[k].append(rest[a].distance_to(rest[b]) * rig.s)

func _at(k: int) -> Vector3:
	return rig.w[0] + rig.q[0] * ((rest[k] - Vector3(0, .98, 0)) * rig.s)

## Both bodies as tapered capsules: [key, a, b, radius a, radius b]
func _bodies(o: Rig) -> Array:
	var W := rig.w
	var s := rig.s
	var L := []
	var P := func(b: int, x: float, y: float, z: float) -> Vector3: return rig.pt(b, Vector3(x, y - rig.J[b].y, z - rig.J[b].z))
	var add := func(k: String, a: Vector3, b: Vector3, ra: float, rb: float, sc: float) -> void: L.append([k, a, b, ra * sc, rb * sc])
	for g: int in [1, -1]:
		var h := 11 if g > 0 else 14
		var jx := rig.J[h].x
		var knee := rig.pt(h, Vector3(g * .105 - jx, -.20, .009))
		add.call("t%d" % g, rig.pt(h, Vector3(g * .103 - jx, -.01, .004)), knee, .107 + th, .097 + th, s)
		add.call("u%d" % g, knee, W[h + 1], .097 + th, .061 + th * .5, s)
		add.call("v%d" % g, W[h + 1], W[h + 2], .052, .036, s)
		add.call("w%d" % g, P.call(1, g * .036, 1.02, 0), P.call(2, g * .036, 1.20, 0), .066, .070, s)
		add.call("r%d" % g, P.call(2, g * .046, 1.20, 0), P.call(2, g * .046, 1.38, -.01), .074, .078, s)
		var f := 6 if g > 0 else 9
		add.call("f%d" % g, W[f], W[f + 1], .036, .030, s)
		add.call("h%d" % g, W[f + 1], W[f + 1] + (W[f + 1] - W[f]).normalized() * .08 * s, .036, .036, s)
	add.call("q", P.call(0, .054, 1.012, 0), P.call(0, -.054, 1.012, 0), .078, .078, s)
	add.call("p", P.call(0, .055, .965, 0), P.call(0, -.055, .965, 0), .088, .088, s)
	add.call("b", P.call(0, .066, .925, -.046), P.call(0, -.066, .925, -.046), .086, .086, s)
	var w := o.w
	var z := o.s
	add.call("H", o.pt(4, Vector3(0, .075, 0)), o.pt(4, Vector3(0, .115, 0)), .098 * o.head_scale, .092 * o.head_scale, z)
	add.call("N", w[3], w[4], .056, .056, z)
	add.call("S", w[5], w[8], .066, .066, z)
	for g: int in [1, -1]:
		var a := 5 if g > 0 else 8
		var l := 11 if g > 0 else 14
		add.call("T%d" % g, o.pt(0, Vector3(g * .05, 0, 0)), o.pt(2, Vector3(g * .055, .06, 0)), .098, .112, z)
		add.call("A%d" % g, w[a], w[a + 1], .054, .044, z)
		add.call("F%d" % g, w[a + 1], w[a + 2], .044, .034, z)
		add.call("G%d" % g, w[a + 2], w[a + 2] + (w[a + 2] - w[a + 1]).normalized() * .09 * z, .042, .042, z)
		add.call("Q%d" % g, w[l], w[l + 1], .090, .062, z)
		add.call("R%d" % g, w[l + 1], w[l + 2], .060, .046, z)
	return L

## [a, b, radius a, radius b, last a, last b, key] for the bodies close enough to touch the cloth
func _solids(o: Rig) -> Array:
	var out := []
	var now := {}
	for e: Array in _bodies(o):
		var was: Array = _prev.get(e[0], e)
		now[e[0]] = e
		if drape > 0 and e[0][0] in ("AFGTS" if drape > 1 else "AFG"): # the other fighter's arms (and torso, when lying on them) don't catch the skirt here
			continue
		if ((e[1] + e[2]) * .5).distance_to(rig.w[0]) < .42 + e[1].distance_to(e[2]) * .5 + e[3]:
			out.append([e[1], e[2], e[3] + .011, e[4] + .011, was[1], was[2], e[0]])
	_prev = now
	return out

func _aim_tuck() -> void:
	_tuck_w.resize(0)
	if tuck <= 0:
		return
	_tuck_w.resize(COUNT)
	_tuck_to.resize(COUNT)
	_tuck_w.fill(0)
	var w := rig.w
	var c := w[0] + rig.q[0] * Vector3(0, -.075 * rig.s, 0)
	var dir := (w[12].lerp(w[15], .5) - w[11].lerp(w[14], .5)).normalized()
	for k in range(64, COUNT):
		var r := rest[k]
		var m := 1.0 - (r.x / .075) * (r.x / .075)
		if m <= 0:
			continue
		var j := k >> 5
		_tuck_to[k] = c + dir * (.02 + .015 * j) * rig.s + rig.q[0] * Vector3(r.x * .6, 0, .02 if r.z > 0 else -.02) * rig.s
		_tuck_w[k] = m * minf(1, (j - 1) / 3.0) * .10 * tuck

func resettle() -> void:
	_cold = true

func update(dt: float, other: Rig) -> void:
	finish()
	_pull_down = rig.q[0] * Vector3(0, -.0036 * drape, 0)
	_aim_tuck()
	if _cold or p[0].distance_to(_at(0)) > .45:
		_settle(other)
		return
	_acc = minf(_acc + dt, .05)
	var n := int(_acc * 60 + 1e-4)
	if n < 1:
		return
	_acc -= n / 60.0
	if drape > 2: # face down with straight legs: keep returning to the natural shape, so it can never stay flipped up
		var m := 1.0 - pow(.86, n)
		for k in range(CN, COUNT):
			var d := (_at(k) - p[k]) * m
			p[k] += d
			q[k] += d
	var top := PackedVector3Array()
	for i in CN:
		top.append(_at(i))
	_task = WorkerThreadPool.add_task(_run.bind(n, _solids(other), p.slice(0, CN), top), true)

func _run(n: int, S: Array, from: PackedVector3Array, to: PackedVector3Array) -> void:
	var t0 := Time.get_ticks_usec()
	for k in range(1, n + 1):
		var f := k / float(n)
		var g := (k - 1) / float(n)
		var T := []
		for e: Array in S:
			T.append([e[4].lerp(e[0], f), e[5].lerp(e[1], f), e[2], e[3], e[4].lerp(e[0], g), e[5].lerp(e[1], g)])
		var top := PackedVector3Array()
		for i in CN:
			top.append(from[i].lerp(to[i], f))
		_step(T, top)
	cost = (Time.get_ticks_usec() - t0) / 1000.0

## Waits for the worker and hands the new shape to the graphics card.
func finish() -> void:
	if _task >= 0:
		WorkerThreadPool.wait_for_task_completion(_task)
		_task = -1

func upload() -> void:
	finish()
	for i in COUNT:
		var a := p[i]
		_img[i * 4] = a.x
		_img[i * 4 + 1] = a.y
		_img[i * 4 + 2] = a.z
	texture.update(Image.create_from_data(CN, 7, false, Image.FORMAT_RGBAF, _img.to_byte_array()))

## First appearance: start in a straight-legged stance and grow into the pose, so nothing begins on the wrong side.
func _settle(other: Rig) -> void:
	_cold = false
	_acc = 0.0
	_prev = {}
	var top := PackedVector3Array()
	for k in COUNT:
		p[k] = _at(k)
		q[k] = p[k]
		if k < CN:
			top.append(p[k])
	var S := _solids(other)
	const STAND := {t = [.93, .10, .74, .105], u = [.74, .105, .505, .112], v = [.505, .112, .085, .112]}
	for k in range(1, 71):
		var f := smoothstep(0.0, 1.0, k / 50.0)
		var g := smoothstep(0.0, 1.0, (k - 1) / 50.0)
		var T := []
		for e: Array in S:
			var key: String = e[6]
			if STAND.has(key[0]):
				var v: Array = STAND[key[0]]
				var h := 1.0 if key[1] == "1" else -1.0
				var a := rig.w[0] + rig.q[0] * (Vector3(h * v[1], v[0] - .98, .004) * rig.s)
				var b := rig.w[0] + rig.q[0] * (Vector3(h * v[3], v[2] - .98, .004) * rig.s)
				T.append([a.lerp(e[0], f), b.lerp(e[1], f), e[2], e[3], a.lerp(e[0], g), b.lerp(e[1], g)])
			else:
				var m := 1.0 if key[0] in "wrpqb" else f
				T.append([e[0], e[1], e[2] * m, e[3] * m, e[0], e[1]])
		_step(T, top)

func _step(S: Array, top: PackedVector3Array) -> void:
	for i in CN:
		p[i] = top[i]
		q[i] = top[i]
	for k in range(CN, COUNT):
		var a := p[k]
		var v := ((a - q[k]) * .975).limit_length(.07)
		q[k] = a
		v.y -= .0027
		v += _pull_down
		p[k] = a + v
		if _tuck_w.size() and _tuck_w[k] > 0:
			p[k] += (_tuck_to[k] - p[k]) * _tuck_w[k]
	for it in PASSES:
		for t in 5:
			if t > 2 and it % 2 == 0:
				continue
			_pull(t, _ka[t], _kb[t], _kl[t])
		for k in range(CN, COUNT):
			var o := p[k & 31]
			var d := p[k] - o
			var m := _reach[k]
			if d.length_squared() > m * m:
				p[k] = o + d.normalized() * m
		if it % 2 == 1:
			_collide(S)

func _pull(t: int, A: PackedInt32Array, B: PackedInt32Array, R: PackedFloat32Array) -> void:
	for c in A.size():
		var a := A[c]
		var b := B[c]
		var d := p[b] - p[a]
		var l := d.length()
		var r := R[c]
		var e := 0.0
		if t == 0:
			e = l - r if l > r else (l - r) * .5
		elif t == 1: # the pleats open a little before the cloth pulls tight
			e = (l - r * 1.25) * .9 + r * .03 if l > r * 1.25 else (l - r) * .17
		elif t == 2:
			e = (l - r * 1.2) * .5 if l > r * 1.2 else (l - r) * .07
		elif l < r:
			e = (l - r) * (.14 if t == 3 else .28)
		else:
			continue
		d *= e / maxf(l, 1e-6)
		if a < CN:
			if b >= CN:
				p[b] -= d
		else:
			d *= .5
			p[a] += d
			p[b] -= d

func _collide(S: Array) -> void:
	var hit := PackedByteArray()
	hit.resize(COUNT)
	for z in range(S.size() - 1, -1, -1):
		var c: Array = S[z]
		var a: Vector3 = c[0]
		var ab: Vector3 = c[1] - a
		var ra: float = c[2]
		var dr: float = c[3] - ra
		var va: Vector3 = a - c[4]
		var dv: Vector3 = (c[1] - c[5]) - va
		var inv := 1.0 / maxf(ab.length_squared(), 1e-9)
		for k in range(CN, COUNT):
			var ap := p[k] - a
			var t := clampf(ap.dot(ab) * inv, 0.0, 1.0)
			var d := ap - ab * t
			var r := ra + dr * t
			var l := d.length_squared()
			if l < r * r:
				l = maxf(sqrt(l), 1e-6)
				var n := p[k] + d * ((r - l) / l)
				p[k] = n
				hit[k] += 1
				q[k] = q[k].lerp(n - va - dv * t, .35) # friction: ride along with what it touches
	for k in range(CN, COUNT):
		if hit[k] > 1: # pinched between two bodies: stay put instead of buzzing
			q[k] = q[k].lerp(p[k], .7)
		if p[k].y < .014:
			p[k].y = .014
			q[k].x = lerpf(q[k].x, p[k].x, .5)
			q[k].z = lerpf(q[k].z, p[k].z, .5)

## How far the sheet has strayed from the hips, or infinity if it has blown up.
func spread() -> float:
	finish()
	var m := 0.0
	for a in p:
		if not a.is_finite():
			return INF
		m = maxf(m, a.distance_to(rig.w[0]))
	return m
