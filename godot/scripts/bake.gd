class_name Bake
## Reads the baked model files in res://data and turns them into Godot meshes.

static func read(name: String) -> Dictionary:
	var f := FileAccess.open("res://data/%s.bin" % name, FileAccess.READ)
	assert(f != null, "missing model file " + name)
	var size := f.get_32()
	var raw := f.get_buffer(f.get_length() - 4).decompress(size, FileAccess.COMPRESSION_GZIP)
	return {raw = raw, nv = raw.decode_u32(0), ni = raw.decode_u32(4), at = 8}

static func floats(d: Dictionary, n: int) -> PackedFloat32Array:
	var a: PackedFloat32Array = d.raw.slice(d.at, d.at + n * 4).to_float32_array()
	d.at += n * 4
	return a

static func ints(d: Dictionary, n: int) -> PackedInt32Array:
	var a: PackedInt32Array = d.raw.slice(d.at, d.at + n * 4).to_int32_array()
	d.at += n * 4
	return a

static func vec3s(a: PackedFloat32Array) -> PackedVector3Array:
	var o := PackedVector3Array()
	o.resize(a.size() / 3)
	for i in o.size():
		o[i] = Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2])
	return o

const RGB := Mesh.ARRAY_CUSTOM_RGB_FLOAT

static func wrestler(name: String) -> ArrayMesh:
	var d := read(name)
	var pos := floats(d, d.nv * 3)
	var paint := floats(d, d.nv * 3)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = vec3s(pos)
	a[Mesh.ARRAY_NORMAL] = vec3s(floats(d, d.nv * 3))
	a[Mesh.ARRAY_BONES] = ints(d, d.nv * 4)
	a[Mesh.ARRAY_WEIGHTS] = floats(d, d.nv * 4)
	a[Mesh.ARRAY_CUSTOM0] = paint # unposed position: the outfits are painted in this space
	a[Mesh.ARRAY_CUSTOM1] = floats(d, d.nv) # material: 0 body 1 head 2 hands 3 hair 4 loose hair 5 skirt 6 shoes
	a[Mesh.ARRAY_INDEX] = ints(d, d.ni)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, RGB << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT | Mesh.ARRAY_CUSTOM_R_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	m.custom_aabb = AABB(Vector3(-6, -2, -6), Vector3(12, 6, 12))
	return m

## The skirt has no bones: CUSTOM2 says where on the cloth sheet each vertex sits, and its pleat.
static func skirt(name: String) -> Dictionary:
	var d := read(name + "_skirt")
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	var paint := floats(d, d.nv * 3)
	a[Mesh.ARRAY_VERTEX] = vec3s(paint)
	a[Mesh.ARRAY_NORMAL] = vec3s(floats(d, d.nv * 3))
	a[Mesh.ARRAY_CUSTOM0] = paint
	a[Mesh.ARRAY_CUSTOM1] = floats(d, d.nv)
	a[Mesh.ARRAY_CUSTOM2] = floats(d, d.nv * 4)
	a[Mesh.ARRAY_INDEX] = ints(d, d.ni)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, RGB << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT | Mesh.ARRAY_CUSTOM_R_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT | Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT)
	m.custom_aabb = AABB(Vector3(-6, -2, -6), Vector3(12, 6, 12))
	return {mesh = m, rest = vec3s(floats(d, Cloth.COUNT * 3))}

static func arena() -> ArrayMesh:
	var d := read("arena")
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = vec3s(floats(d, d.nv * 3))
	a[Mesh.ARRAY_NORMAL] = vec3s(floats(d, d.nv * 3))
	a[Mesh.ARRAY_CUSTOM0] = floats(d, d.nv * 3)
	a[Mesh.ARRAY_CUSTOM1] = floats(d, d.nv * 3)
	a[Mesh.ARRAY_INDEX] = ints(d, d.ni)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, RGB << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT | RGB << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT)
	return m

static func beams() -> ArrayMesh:
	var d := read("beams")
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = vec3s(floats(d, d.nv * 3))
	a[Mesh.ARRAY_CUSTOM0] = floats(d, d.nv * 2)
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, Mesh.ARRAY_CUSTOM_RG_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	return m

static func crowd() -> MultiMesh:
	var d := read("crowd")
	var at := floats(d, d.nv * 4)
	var col := floats(d, d.nv * 4)
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(0, 0, 0), Vector3(1, 0, 0), Vector3(1, 1, 0), Vector3(0, 0, 0), Vector3(1, 1, 0), Vector3(0, 1, 0)])
	a[Mesh.ARRAY_TEX_UV] = PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)])
	var q := ArrayMesh.new()
	q.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.use_custom_data = true
	mm.mesh = q
	mm.instance_count = d.nv
	for i in int(d.nv):
		mm.set_instance_transform(i, Transform3D(Basis(), Vector3(at[i * 4], at[i * 4 + 1], at[i * 4 + 2])))
		mm.set_instance_custom_data(i, Color(at[i * 4 + 3], col[i * 4 + 3], 0, 0))
		mm.set_instance_color(i, Color(col[i * 4], col[i * 4 + 1], col[i * 4 + 2]))
	mm.custom_aabb = AABB(Vector3(-20, -2, -20), Vector3(40, 10, 40))
	return mm
