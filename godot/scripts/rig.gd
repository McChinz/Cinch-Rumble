class_name Rig
extends RefCounted
## Solves a full skeleton from a torso placement and four limb targets (two-bone IK).

const PEL := 0
const CHE := 2
const NEC := 3
const HEA := 4
const BONE := {pel = 0, spi = 1, che = 2, nec = 3, hea = 4, uaL = 5, faL = 6, haL = 7, uaR = 8, faR = 9, haR = 10, thL = 11, shL = 12, ftL = 13, thR = 14, shR = 15, ftR = 16}
const LIMB := {la = [5, 6, 7], ra = [8, 9, 10], ll = [11, 12, 13], rl = [14, 15, 16]}
const HALF := [[19, 11, 12, 12], [20, 14, 15, 15], [21, 5, 6, 6], [22, 8, 9, 9], [23, 0, 11, 11], [24, 0, 14, 14]]
const COUNT := 29 # 27 and 28 are half-way ankles; 25 and 26 carry the open hands, shown while a palm is planted on the mat
const ARMD := Vector3(.72, -.69, 0)

var J: Array[Vector3] = [] # rest joints
var s := 1.0
var head_scale := 0.92
var heel := 0.0
var q: Array[Quaternion] = []
var w: Array[Vector3] = []
var rest := {}
var open_hand := [0.0, 0.0]
var tail_p: Array[Vector3] = []
var tail_v: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]

static func cols(x: Vector3, y: Vector3, z: Vector3) -> Quaternion:
	return Quaternion(Basis(x, y, z).orthonormalized())

## head direction u, belly direction f
static func look(u: Vector3, f: Vector3) -> Quaternion:
	var y := u.normalized()
	var x := y.cross(f).normalized()
	return cols(x, y, x.cross(y))

static func dn(d: Vector3, n: Vector3) -> Quaternion:
	return cols(d, n, d.cross(n))

func _init(def: Dictionary) -> void:
	s = def.h / 1.8
	head_scale = def.head_scale
	heel = def.heel
	for j in def.joints:
		J.append(Vector3(j[0], j[1], j[2]))
		w.append(J[-1])
		q.append(Quaternion.IDENTITY)
	for k: String in LIMB:
		var a: Vector3 = J[LIMB[k][0]]
		var b: Vector3 = J[LIMB[k][1]]
		var c: Vector3 = J[LIMB[k][2]]
		var pole := Vector3(0, 0, -1) if k[1] == "a" else Vector3(0, 0, 1)
		var d1 := (b - a).normalized()
		var d2 := (c - b).normalized()
		rest[k] = {l1 = a.distance_to(b), l2 = b.distance_to(c), q1 = dn(d1, d1.cross(pole).normalized()).inverse(), q2 = dn(d2, d2.cross(pole).normalized()).inverse()}

func pt(i: int, off: Vector3) -> Vector3:
	return w[i] + q[i] * (off * s)

func _bend(a: Vector3, k: float) -> Quaternion:
	return Quaternion(Vector3.UP, deg_to_rad(a.z) * k) * Quaternion(Vector3.BACK, deg_to_rad(a.y) * k) * Quaternion(Vector3.RIGHT, deg_to_rad(a.x) * k)

func _child(p: int, c: int, r: Quaternion) -> void:
	q[c] = q[p] * r
	w[c] = w[p] + q[p] * ((J[c] - J[p]) * s)

func torso(p: Vector3, rot: Quaternion, spine: Vector3, head: Vector3) -> void:
	w[0] = p
	q[0] = rot
	_child(0, 1, _bend(spine, .5))
	_child(1, 2, _bend(spine, .5))
	_child(2, 3, _bend(head, .45))
	_child(3, 4, _bend(head, .55))
	for k: String in LIMB:
		var a: int = LIMB[k][0]
		var b := CHE if k[1] == "a" else PEL
		w[a] = w[b] + q[b] * ((J[a] - J[b]) * s)

func limb(k: String, t: Vector3, pole: Vector3, flat: float) -> void:
	var a: int = LIMB[k][0]
	var b: int = LIMB[k][1]
	var c: int = LIMB[k][2]
	var arm := k[1] == "a"
	var R: Dictionary = rest[k]
	var l1: float = R.l1 * s
	var l2: float = R.l2 * s
	var d := t - w[a]
	var L := d.length()
	d = d.normalized()
	if arm:
		var pull := clampf(L - (l1 + l2) * .97, 0, .06)
		w[a] += d * pull
		L -= pull
	L = clampf(L, absf(l1 - l2) + .06, (l1 + l2) * .995)
	var n := d.cross(pole)
	if n.length() < .01:
		n = d.cross(Vector3(.3, .2, .9))
	n = n.normalized()
	var m := n.cross(d).normalized()
	var ca := clampf((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)
	var sa := sqrt(1 - ca * ca)
	# keep knees and elbows on top of the mat by swinging them around the limb axis
	var cy := w[a].y + d.y * l1 * ca
	var rr := l1 * sa
	var mn := (.04 if arm else .062) * s
	if rr > 1e-4 and cy + rr * m.y < mn:
		var am := maxf(Vector2(m.y, n.y).length(), 1e-6)
		var p0 := atan2(n.y, m.y)
		var o := acos(clampf((mn - cy) / (rr * am), -1, 1))
		var a1 := wrapf(p0 + o, -PI, PI)
		var a2 := wrapf(p0 - o, -PI, PI)
		var f := a1 if absf(a1) < absf(a2) else a2
		var m2 := m * cos(f) + n * sin(f)
		n = n * cos(f) - m * sin(f)
		m = m2
	w[b] = w[a] + d * (l1 * ca) + m * (l1 * sa)
	w[c] = w[a] + d * L
	q[a] = dn((w[b] - w[a]).normalized(), n) * R.q1
	q[b] = dn((w[c] - w[b]).normalized(), n) * R.q2
	if arm:
		q[c] = q[b]
		var i := 0 if k[0] == "l" else 1
		open_hand[i] = smoothstep(0.0, 1.0, (absf(flat) - .35) / .4)
		if flat > 0: # palm down, fingers forward
			var sx := -1.0 if i else 1.0
			var up := q[CHE] * Vector3.UP
			var d2 := (w[c] - w[b]).normalized()
			var lie := clampf(flat - 1, 0, 1) # above 1: the forearm lies on the mat too, so the hand follows it
			var F := Vector3(up.x * (1 - lie) + d2.x * (.35 + lie), 0, up.z * (1 - lie) + d2.z * (.35 + lie)).normalized()
			var ad := ARMD.normalized()
			q[c] = q[b].slerp(dn(F, Vector3.DOWN) * dn(Vector3(ad.x * sx, ad.y, 0), Vector3(ad.y * sx, -ad.x, 0)).inverse(), minf(flat, 1))
		elif flat < 0: # a relaxed open hand, palm up, straight on from the forearm
			var sx := -1.0 if i else 1.0
			var d2 := (w[c] - w[b]).normalized()
			var F := Vector3(d2.x, d2.y * .5, d2.z).normalized()
			var N := (Vector3.UP - F * F.y).normalized()
			var ad := ARMD.normalized()
			q[c] = q[b].slerp(dn(F, N) * dn(Vector3(ad.x * sx, ad.y, 0), Vector3(ad.y * sx, -ad.x, 0)).inverse(), -flat)
		q[25 + i] = q[c]
		w[25 + i] = w[c]
	else:
		var r := q[b] * Quaternion(Vector3.RIGHT, deg_to_rad(12 if heel > 0 else 35)) # heels already hold the foot pointed
		if flat > 0:
			var f := q[b] * Vector3(0, 0, 1)
			f.y = 0
			r = r.slerp(look(Vector3.UP, f.normalized()), flat)
		q[c] = r

## Loose hair: a two-link chain with gravity that slides over the head, neck, back and mat.
func tail(dt: float) -> void:
	var k := s * head_scale
	var o := w[HEA] + q[HEA] * ((J[17] - J[HEA]) * k)
	var L := [J[17].distance_to(J[18]) * k, .17 * k]
	var down := q[HEA] * Vector3.DOWN
	var bk := q[HEA] * Vector3(0, 0, -1)
	var back := q[CHE] * Vector3(0, 0, -1)
	var h := clampf(dt, 0, .04)
	if tail_p.is_empty() or tail_p[0].distance_to(o) > .7:
		tail_p = [o + down * L[0], o + down * (L[0] + L[1])]
		tail_v = [Vector3.ZERO, Vector3.ZERO]
	var balls := [[pt(HEA, Vector3(0, .1, -.005)), .09], [w[3], .055], [w[2].lerp(w[3], .8), .09], [w[2].lerp(w[3], .45), .122], [w[2].lerp(w[3], .1), .118], [w[5], .075], [w[8], .075]]
	var N: Array[Vector3] = []
	for i in 2:
		N.append(tail_p[i] + (tail_v[i] + Vector3(0, -9.8 * h, 0)) * exp(-8 * h) * h)
	for it in 4:
		N[0] = o + (N[0] - o).normalized() * L[0]
		N[1] = N[0] + (N[1] - N[0]).normalized() * L[1]
		for i in 2:
			for b in balls:
				var d: Vector3 = N[i] - b[0]
				if d.length() < b[1] * k:
					N[i] = b[0] + (d + (back if i else bk) * .03).normalized() * b[1] * k
			N[i].y = maxf(N[i].y, .035)
	if h > .004:
		for i in 2:
			tail_v[i] = ((N[i] - tail_p[i]) / h).clamp(Vector3.ONE * -3, Vector3.ONE * 3)
	tail_p = N
	w[17] = o
	q[17] = _hang(N[0] - o)
	w[18] = N[0]
	q[18] = _hang(N[1] - N[0])

func _hang(d: Vector3) -> Quaternion:
	var y := -d.normalized()
	var f := q[HEA] * Vector3(0, 0, 1)
	return look(y, q[HEA] * Vector3.UP if absf(y.dot(f)) > .95 else f)

func apply(sk: Skeleton3D) -> void:
	for h in HALF:
		q[h[0]] = q[h[1]].slerp(q[h[2]], .5)
		w[h[0]] = w[h[3]]
	# a tightly folded knee squeezes flesh into the crook: thicken the half-angle bone towards the fold
	var fold := {}
	for h in [[19, 11, 12], [20, 14, 15]]:
		var ang := 2 * acos(minf(1, absf(q[h[1]].dot(q[h[2]]))))
		var f := smoothstep(0.0, 1.0, (ang - .7) / 1.3)
		fold[h[0]] = f
		w[h[0]] += q[h[0]] * (Vector3(0, -.004, -.030) * f * s)
	# ankle: the foot swings about the front of the joint, so the instep runs straight on from the shin
	var shift := {}
	for h in [[27, 12, 13], [28, 15, 16]]:
		q[h[0]] = q[h[1]].slerp(q[h[2]], .5)
		var pv := Vector3(0, 0, .020 * s)
		var at := w[h[2]] + q[h[1]] * pv
		shift[h[0]] = at - q[h[0]] * pv
		shift[h[2]] = at - q[h[2]] * pv
	for i in COUNT:
		var k := s * head_scale if i in [4, 17, 18] else s
		if i == 7 or i == 10: # swap the closed hand for the open one
			k = s * maxf(.001, 1 - open_hand[0 if i == 7 else 1])
		elif i == 25 or i == 26:
			k = s * maxf(.001, open_hand[i - 25])
		sk.set_bone_pose_position(i, shift.get(i, w[i]))
		sk.set_bone_pose_rotation(i, q[i].normalized())
		var fo: float = fold.get(i, 0.0)
		sk.set_bone_pose_scale(i, Vector3(k * (1 + .10 * fo), k, k * (1 + .50 * fo)))

## Body volumes used for soft contact shadows.
func spheres() -> Array[Vector4]:
	var o: Array[Vector4] = []
	var add := func(p: Vector3, r: float) -> void: o.append(Vector4(p.x, p.y, p.z, r * s))
	add.call(w[0], .15)
	add.call(w[1].lerp(w[2], .5), .14)
	add.call(w[2].lerp(w[3], .45), .17)
	add.call(pt(4, Vector3(0, .11, 0)), .11)
	for v in [[5, 6, .5, .07], [6, 7, .6, .06], [8, 9, .5, .07], [9, 10, .6, .06], [11, 12, .6, .09], [12, 13, .6, .07], [14, 15, .6, .09], [15, 16, .6, .07]]:
		add.call(w[v[0]].lerp(w[v[1]], v[2]), v[3])
	return o
