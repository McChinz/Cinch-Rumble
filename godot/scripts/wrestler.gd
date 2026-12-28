class_name Wrestler
extends Node3D
## A wrestler in the scene: skinned mesh, skeleton and material, driven by an Actor.

static var meshes := {}
static var skirts := {}
var actor: Actor
var skeleton := Skeleton3D.new()
var material := ShaderMaterial.new()
var cloth_material: ShaderMaterial

func _init(def: Dictionary, index: int) -> void:
	actor = Actor.new(def)
	name = def.name.replace(" ", "")
	var skin := Skin.new()
	for i in Rig.COUNT:
		skeleton.add_bone("b%d" % i)
		skin.add_bind(i, Transform3D(Basis(), -actor.rig.J[i]))
	add_child(skeleton)
	if not meshes.has(def.id):
		meshes[def.id] = Bake.wrestler(def.id)
	var mi := MeshInstance3D.new()
	mi.mesh = meshes[def.id]
	mi.skin = skin
	mi.material_override = material
	skeleton.add_child(mi)
	mi.skeleton = NodePath("..")
	material.shader = preload("res://shaders/wrestler.gdshader")
	var l: Dictionary = def.look
	for u: String in {uSkin = "skin", uC1 = "c1", uC2 = "c2", uC3 = "c3", uHair = "hc", uEyeC = "eye", uSha = "sha", uLipC = "lipc"}:
		material.set_shader_parameter(u, Actor.v3(l[{uSkin = "skin", uC1 = "c1", uC2 = "c2", uC3 = "c3", uHair = "hc", uEyeC = "eye", uSha = "sha", uLipC = "lipc"}[u]]))
	for u: Array in [["uBelt", "belt"], ["uGlove", "glove"], ["uElbow", "elbow"], ["uMetal", "metal"], ["uShine", "shine"], ["uNoPad", "nopad"], ["uLines", "lines"], ["uFreck", "freck"]]:
		material.set_shader_parameter(u[0], float(l.get(u[1], 0)))
	var bald: bool = l.hair == "bald" or l.hair == "mohawk"
	material.set_shader_parameter("uBoot", float(l.get("boot", .335)))
	material.set_shader_parameter("uSk", Vector2(l.get("sk1", .8), l.get("sk0", 1.045)))
	material.set_shader_parameter("uFit", int(l.fit))
	material.set_shader_parameter("uMe", index)
	material.set_shader_parameter("uFem", 1.0 if l.fem else 0.0)
	material.set_shader_parameter("uShave", .55 if l.hair == "bald" else (1.0 if l.hair == "mohawk" else 0.0))
	material.set_shader_parameter("uHasHair", 0.0 if bald else 1.0)
	material.set_shader_parameter("uStub", .8 if l.beard else float(l.stub))
	var J := actor.rig.J
	material.set_shader_parameter("uArm", Vector4(J[5].x, J[5].y, l.get("sleeve", .2), J[12].x))
	if l.fem: # eye size, eye tilt, lip fullness, brow height
		var f: Dictionary = l.get("face", {})
		material.set_shader_parameter("uFace", Vector4(f.get("es", 1), f.get("tilt", 1), f.get("lp", 1), f.get("brow", 0)))
		# heavy eyeliner, black lipstick, and where a smaller nose puts the nostrils
		var np: float = f.get("np", 1)
		material.set_shader_parameter("uMake", Vector4(f.get("ln", 0), f.get("bl", 0), f.get("nl", 0) + (1 - np) * .0036, f.get("nw", 1) if np < 1 else 1.0))
	material.set_shader_parameter("uHeadScale", actor.rig.s * actor.rig.head_scale)
	if def.get("skirt", false):
		if not skirts.has(def.id):
			skirts[def.id] = Bake.skirt(def.id)
		actor.cloth = Cloth.new(skirts[def.id].rest, actor.rig, l.get("thigh", 1.0))
		cloth_material = material.duplicate()
		cloth_material.set_shader_parameter("uCloth", 1.0)
		cloth_material.set_shader_parameter("uClS", actor.rig.s)
		cloth_material.set_shader_parameter("uCl", actor.cloth.texture)
		var sk := MeshInstance3D.new()
		sk.mesh = skirts[def.id].mesh
		sk.material_override = cloth_material
		add_child(sk)

func sync(occ: Array) -> void:
	actor.rig.apply(skeleton)
	if cloth_material:
		actor.cloth.upload()
		cloth_material.set_shader_parameter("uOcc", occ)
		var cam := get_viewport().get_camera_3d()
		if cam:
			cloth_material.set_shader_parameter("uCam", cam.global_position)
	material.set_shader_parameter("uOcc", occ)
	material.set_shader_parameter("uHead", Basis(actor.rig.q[4].normalized()))
	material.set_shader_parameter("uJaw", actor.jaw)
	material.set_shader_parameter("uBlink", actor.blink)
	material.set_shader_parameter("uStrain", actor.strain)
	material.set_shader_parameter("uSweat", actor.sweat)
	material.set_shader_parameter("uRed", actor.red)
