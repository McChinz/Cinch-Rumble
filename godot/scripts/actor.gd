class_name Actor
extends RefCounted
## One wrestler's animation state: which hold, which side of it, and how far through the blend.

static var poses := {}
const SOLO := ["stand", "block", "taunt", "win", "down", "kneel"]

var _hung := false
var def: Dictionary
var rig: Rig
var pose := {}
var pose_name := ""
var slot := ""
var cur := {}
var from := {}
var t := 1.0
var dur := 1.0
var shake := 0.0
var sweat := .25
var red := 0.0
var o := Vector3.ZERO
var yaw := 0.0
var walk := 0.0
var v := Vector3.ZERO
var strain := 0.0
var blink := 0.0
var jaw := 0.0
var cloth: Cloth
var fold := NAN # degrees the free calf is folded under the thigh
var fold_v := 0.0
var grip := 1.0 # 0 = just caught, 1 = fully cinched up
var _bl := 1.0
var _qy := Quaternion.IDENTITY

func _init(d: Dictionary) -> void:
	def = d
	rig = Rig.new(d)

static func load_poses() -> void:
	poses = JSON.parse_string(FileAccess.get_file_as_string("res://data/poses.json"))

func play(p: String, side: String, time := .35) -> void:
	if p == pose_name and side == slot:
		return
	pose_name = p
	slot = side
	pose = poses[p][side]
	from = cur.duplicate(true)
	t = 0.0
	dur = time

static func v3(a: Array, i := 0) -> Vector3:
	return Vector3(a[i], a[i + 1], a[i + 2])

func _target(T: Array, other: Actor, k: float) -> Vector3:
	var a: Array = T[0]
	if not a[0] is String:
		return o + _qy * (v3(a) * k)
	var n: String = a[0]
	var r := other.rig
	if n.begins_with("me:"):
		r = rig
		n = n.substr(3)
		if n == "che" or n[0] == "t":
			return r.w[Rig.BONE[n]] + (r.q[2] if n == "che" else _qy) * (v3(a, 1) * r.s)
	return r.w[Rig.BONE[n]] + _qy * v3(a, 1)

static func _wave(time: float, a: float, b: float, k: float) -> float:
	return sin(time * a + b) * k

## A heel kick every T seconds: [foot lifted, foot on target, jolt of the one who takes it]
static func jab(T: float, time: float) -> Vector3:
	var p := fmod(time, T)
	var a := smoothstep(0.0, .26, p) * (1 - smoothstep(.62, 1.05, p))
	var b := smoothstep(.28, .39, p) * (1 - smoothstep(.50, .90, p))
	return Vector3(a, b, 0.0 if p < .36 else smoothstep(.36, .42, p) * exp(-maxf(0, p - .42) * 5))

static func animate(A: Actor, D: Actor, dt: float, time: float) -> void:
	for f: Actor in [A, D]:
		f.t = minf(1, f.t + dt / f.dur)
		f._swing(dt, time)
	for it in 2:
		A._solve(D, time, true)
		D._solve(A, time, false)
	for f: Actor in [A, D]:
		f.rig.tail(dt)
		if f.cloth:
			f.cloth.drape = f.pose.get("drape", 0.0)
			f.cloth.tuck = f.pose.get("tuck", 0.0)
			if f.cloth.tuck <= 0: # fresh into a hold like this: let the cloth settle once from its natural shape
				f._hung = false
			elif f.t > .8 and not f._hung:
				f._hung = true
				f.cloth.resettle()
			f.cloth.update(dt, (D if f == A else A).rig)
		f._face(dt, time, f == A)

## The free calf hangs from the knee and sways like a pendulum.
func _swing(dt: float, time: float) -> void:
	var sways: bool = pose.get("sway", "") == "ll"
	var to := 4 * sin(time * 1.9) if sways else 0.0
	var k := 22.0 if sways else 90.0
	var c := 3.3 if sways else 19.0
	var fresh := cur.is_empty() or is_nan(fold)
	if fresh:
		fold = to
		fold_v = 0.0
		return
	var n := maxi(1, ceili(dt / .0125))
	for i in n:
		fold_v += ((to - fold) * k - fold_v * c) * dt / n
		fold += fold_v * dt / n

## Folds the left calf without moving the thigh: the new ankle target and pole.
func _fold_leg(tg: Vector3, pl: Vector3, fl: float, deg: float, L := "ll") -> Array[Vector3]:
	rig.limb(L, tg, pl, fl)
	var i := 11 if L == "ll" else 14
	var h := rig.w[i]
	var k := rig.w[i + 1]
	var sh := rig.w[i + 2] - k
	var e := k + Quaternion((k - h).cross(sh).normalized(), deg_to_rad(deg)) * sh
	return [e, k - h.lerp(e, .5)]

func _solve(other: Actor, time: float, first: bool) -> void:
	var P := pose
	var s := rig.s
	_qy = Quaternion(Vector3.UP, yaw)
	var k := clampf(s, .89, 1.08)
	var e := smoothstep(0, 1, t)
	var F := from
	var n := func(a: float, b: float) -> float: return sin(time * a + b) * shake
	var br := sin(time * (2.2 + sweat * 2) + (0.0 if first else 2.0))
	var p := o + _qy * (v3(P.p) * k)
	var rot := _qy * Rig.look(v3(P.u), v3(P.f))
	if P.p[1] > .6:
		p.y += rig.heel * s * .85 * ((P.ll[2] if P.ll.size() > 2 else 0.0) + (P.rl[2] if P.rl.size() > 2 else 0.0)) / 2
	p += Vector3(n.call(17, 1), absf(n.call(13, 2)), n.call(15, 3)) * .012
	var sp := v3(P.s) + Vector3(br * 1.3 + n.call(11, 0) * 5, n.call(9, 1) * 5, n.call(12, 2) * 5)
	var hd := v3(P.h) + Vector3(n.call(10, 4) * 8, n.call(8, 1) * 6, n.call(9, 5) * 9)
	if pose_name in SOLO and pose_name != "down":
		p.y += br * .006 - absf(sin(walk)) * .018 * minf(1, v.length())
	var slack := 1.0 - grip
	var lo: Dictionary = P.get("lo", {})
	if slack > .001: # a hold that isn't cinched up yet sits looser than its finished pose
		if lo.has("p"):
			p += _qy * (v3(lo.p) * slack * k)
		if lo.has("s"):
			sp += v3(lo.s) * slack
		if lo.has("h"):
			hd += v3(lo.h) * slack
	var qv := 0.0
	if P.has("sq"): # scissor squeeze
		qv = pow(maxf(0, sin(time * 3.1)), .7) * float(P.sq) * (.35 + .65 * grip)
		if slot == "a":
			sp.x += 6 * qv
			p.y += .012 * qv
		else:
			hd.x -= 7 * qv
			sp.y += 5 * sin(time * 2.3) * (.4 + .6 * qv)
			p.y -= .02 * qv
	var hv := 0.0
	if P.has("pull"):
		hv = (sin(time * 2.6) * .5 + .5 * maxf(0, sin(time * 2.6))) * (.45 + .55 * grip)
	if P.has("pull"): # slow, steady heave on the trapped arm
		if first or slot == "a":
			sp.x -= 7 * hv
		else:
			sp.z -= 4 * hv
	if P.has("buck"): # bridging and squirming underneath, with the top fighter riding it
		var bw := maxf(0, sin(time * 2.3))
		var bk: float = P.buck * bw * bw
		p.y += .035 * bk
		if slot == "d":
			sp.x -= 8 * bk
			sp.y += 6 * P.buck * sin(time * 1.7)
			hd.z += 9 * P.buck * sin(time * 2.9)
	if P.has("shuf"): # shoulders lean from one hand to the other while the knees are re-planted
		sp.z += 6 * P.shuf * sin(time * 2.6)
	var wr: float = sin(time * 1.6) * P.get("wrench", 0.0) # slow side-to-side wrench: hips and legs swing together and drag the trapped head along
	if P.has("wrench"):
		if slot == "a":
			p += _qy * Vector3(.065 * wr * s, 0, 0)
		else:
			sp.z += 9 * wr
			hd.z += 10 * wr
	var rk := .5 - .5 * cos(time * 1.75) if P.has("kick") or P.has("rock") else 0.0
	if P.has("rock") and slot == "a": # slow, steady rhythm: the shoulders lean back and forth while the hips stay put
		sp.x -= P.rock * (rk * 2 - 1)
	var jt := 0.0
	if P.has("jolt"): # takes the kick
		jt = jab(P.jolt, time).z
		sp += Vector3(9, 0, -5) * jt
		hd += Vector3(-13, 0, 6) * jt
	if P.has("press"): # heavy, slow pressure
		sp.x += P.press * (1.5 + 2.5 * sin(time * 2.3 + 2))
	if F:
		p = F.p.lerp(p, e)
		rot = F.q.slerp(rot, e)
		sp = F.s.lerp(sp, e)
		hd = F.h.lerp(hd, e)
	p.y = maxf(p.y, .115)
	rig.torso(p, rot, sp, hd)
	if P.has("pin"): # keep the neck against a point on the opponent's limb, whatever their sizes
		var g: Vector3 = other.rig.w[Rig.BONE[P.pin[0]]].lerp(other.rig.w[Rig.BONE[P.pin[1]]], P.pin[2]) - Vector3(0, P.pin[4] * s, 0) - rig.w[3].lerp(rig.w[4], P.pin[3])
		if P.pin.size() > 5:
			var wide: float = 0.0 if def.look.fem else P.get("wide", 0.0) # broad attackers hold the head a little further out
			g += _qy * ((v3(P.pin, 5) + Vector3(wide, 0, 0)) * other.rig.s)
		var l := g.length()
		p += g * e * minf(1, .3 / (l if l > 0 else 1.0))
		p.y = maxf(p.y, maxf(.115, P.get("sit", 0.0) * s * e)) # sit: never sinks below the lap they are sitting on
		rig.torso(p, rot, sp, hd)
	var cs := Vector3.ZERO
	if P.has("clear"): # the hips never come closer to the other fighter's head than this, whatever the sizes
		var fw: Vector3 = _qy * Vector3(0, 0, 1)
		var near: float = P.clear * s - (other.rig.w[4] - p).dot(fw)
		if near > 0:
			cs = fw * near * -1.4 # the feet move back with them
			p -= fw * near * e
			rig.torso(p, rot, sp, hd)
	var C := {p = p, q = rot, s = sp, h = hd}
	for L: String in ["ll", "rl", "la", "ra"]:
		var T: Array = P[L]
		var tg := _target(T, other, k)
		var pl := _qy * v3(T[1])
		var fl: float = T[2] if T.size() > 2 else 0.0
		if P.has("jab") and P.jab.L == L:
			var jb := jab(P.jab.T, time)
			tg += _qy * ((v3(P.jab.up) * jb.x * (1 - jb.y) + v3(P.jab.hit) * jb.y) * k)
		if P.has("jolt") and L == "rl":
			tg += _qy * Vector3(-.02, 0, -.07) * jt
		if L[1] == "l":
			tg += cs
		if lo.has(L) and slack > .001:
			tg += _qy * (v3(lo[L]) * slack)
		if not T[0][0] is String and fl == 0 and not (P.has("lock") and L[1] == "l") and not (P.has("calm") and L in P.calm):
			var i := L.unicode_at(0) + L.unicode_at(1) * 3
			tg += Vector3(n.call(14, i) * .03, absf(n.call(12, i * 2)) * .035, n.call(16, i * 3) * .03)
		if wr != 0 and slot == "a" and L == "ll":
			tg += _qy * Vector3(.23 * wr * s, 0, 0)
		if P.has("shuf") and L[1] == "l":
			var sd := 1.0 if L == "ll" else -1.0
			var kv: float = maxf(0, sd * sin(time * 2.6)) * P.shuf
			tg += _qy * Vector3(sd * .05, .06, .05) * kv * s
		if L[1] == "l":
			tg.y += rig.heel * fl * s
		if fl > 0 and L[1] == "l" and v.length() > .05:
			var ph := walk + (0.0 if L == "ll" else PI)
			var st := minf(1, v.length() / 1.2)
			tg += v.normalized() * sin(ph) * .2 * st
			tg.y += maxf(0, cos(ph)) * .09 * st
		# crossed legs work as one: the knees keep a set distance and flex up and down together, however hard the fighter strains
		if P.has("lock") and L[1] == "l":
			var lx: float = P.lock[0] + P.lock[1] * slack
			var ly: float = P.lock[2] * (.35 + .65 * (1 - qv))
			var h := Vector2(lx, ly).length() * s
			var l1: float = rig.rest.ll.l1 * s
			var l2: float = rig.rest.ll.l2 * s
			pl = _qy * Vector3(-lx if L == "ll" else lx, ly, 0)
			if L == "ll":
				var hip: Vector3 = rig.w[11]
				tg = hip + (tg - hip).normalized() * (sqrt(l1 * l1 - h * h) + sqrt(l2 * l2 - h * h))
		if P.has("rock") and slot == "d" and L == "ra":
			tg += _qy * Vector3(-1, -.2, 0) * float(P.rock) * (rk * 2 - 1)
		if P.has("pull") and slot == "d" and L == "ra":
			tg += _qy * Vector3(.03, .05, .05) * hv
		if F:
			tg = F[L][0].lerp(tg, e)
			pl = F[L][1].lerp(pl, e)
			fl = lerpf(F[L][2], fl, e)
		tg.y = maxf(tg.y, .07 if L[1] == "l" else lerpf(.035, .024, fl))
		var to := v3(P.toe[L]) if P.has("toe") and P.toe.has(L) else Vector3.ZERO # foot: point, turn, tilt
		if P.has("flick") and P.flick.has(L): # the foot rolls along with the swinging leg
			to += v3(P.flick[L]) * rk
		if F:
			to = F[L][3].lerp(to, e)
		C[L] = [tg, pl, fl, to]
		if L == "ll" and absf(fold) > .05:
			var u := _fold_leg(tg, pl, fl, fold)
			tg = u[0]
			pl = u[1]
		if P.has("kick") and P.kick.has(L):
			var u := _fold_leg(tg, pl, fl, -float(P.kick[L]) * rk * e, L)
			tg = u[0]
			pl = u[1]
		rig.limb(L, tg, pl, fl)
		if to != Vector3.ZERO:
			var ft: int = Rig.LIMB[L][2]
			# turning a foot out starts at the hip: share the twist along the leg so the ankle doesn't wring
			rig.q[ft - 2] = rig.q[ft - 2] * Quaternion(Vector3.UP, deg_to_rad(to.y * .5))
			rig.q[ft - 1] = rig.q[ft - 1] * Quaternion(Vector3.UP, deg_to_rad(to.y))
			rig.q[ft] = rig.q[ft] * Quaternion(Vector3.UP, deg_to_rad(to.y)) * Quaternion(Vector3.BACK, deg_to_rad(to.z)) * Quaternion(Vector3.RIGHT, deg_to_rad(to.x))
		if P.get("sway", "") == L: # relaxed foot swing
			var j: int = Rig.LIMB[L][2]
			var w := time * 2.1
			rig.q[j] = rig.q[j] * Quaternion(Vector3.RIGHT, deg_to_rad(-10 + 15 * sin(w)) * e) * Quaternion(Vector3.BACK, deg_to_rad(11 * sin(w * .5 + .8)) * e)
	cur = C

func _face(dt: float, time: float, first: bool) -> void:
	_bl -= dt
	if _bl < -.16:
		_bl = randf_range(1.2, 4.4)
	var k := 1 - absf(_bl + .08) / .08 if _bl < 0 else 0.0
	strain = lerpf(strain, clampf((shake - .45) * .9, 0, 1), clampf(dt * 6, 0, 1))
	blink = clampf(maxf(k, strain * .42), 0, 1)
	jaw = clampf(strain * (.55 + .25 * sin(time * 5 + (0.0 if first else 2.0))) + sweat * .12, 0, 1)
