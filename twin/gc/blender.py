"""Blender 5.2 in background mode. Import the generated GC animations and make editable scenes."""
from pathlib import Path
import bpy
from mathutils import Vector
import math
folder=Path(__file__).resolve().parents[2]/'.local/work/gc/Models'
# Store material colour on the viewport too, including when a vertex-colour node is present.
def tint(m):
    if not m.node_tree: return
    bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not bs:return
    base=bs.inputs['Base Color']
    if not base.links:m.diffuse_color=base.default_value
    else:
        for i in base.links[0].from_node.inputs:
            if i.type=='RGBA' and not i.links and list(i.default_value)[:3]!=[0.5]*3:
                m.diffuse_color=i.default_value
def camera_for(name):
    return {'ramp':(-.65,-1,.45),'carrier':(.96,-1,.90),'core':(.66,-1,1.13)}.get(name,(.64,-1,.52))
def build(path):
    name=path.stem.split('-')[-1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.fps=30
    bpy.ops.import_scene.gltf(filepath=str(path))
    end=1380 if name=='core' else 240
    s.frame_start=0;s.frame_end=end;s.unit_settings.system='METRIC'
    objs=[o for o in s.objects if o.type=='MESH']
    assert len(objs)>10 and any(o.animation_data for o in s.objects)
    for m in bpy.data.materials:tint(m)
    pts=[]
    def xyz():
        return [o.matrix_world @ Vector(v) for o in objs for v in o.bound_box]
    for f in (0,end//4,end//2,3*end//4,end):
        s.frame_set(f)
        pts+=xyz()
    s.frame_set(0)
    start=xyz()
    s.frame_set(end//2 if name=='carrier' else end)
    assert max((a-b).length for a,b in zip(start,xyz()))>.03
    assert all(math.isfinite(x) for v in pts for x in v)
    center=Vector([(max(v[i] for v in pts)+min(v[i] for v in pts))*.5 for i in range(3)])
    s.frame_set({'core':172,'carrier':0}.get(name,102))
    cam=bpy.data.cameras.new('GC orthographic')
    camera=bpy.data.objects.new('Workshop camera',cam);s.collection.objects.link(camera);s.camera=camera
    cam.type='ORTHO';camera.location=center+Vector(camera_for(name)).normalized()*(540 if name=="core" else 50)
    camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    inv=camera.matrix_world.inverted()
    projected=[inv@v for v in pts]
    if name=='core':
        dy=(max(p.y for p in projected)+min(p.y for p in projected))/2
        camera.location+=camera.matrix_world.to_quaternion()@Vector((0,dy,0))
        for pt in projected:pt.y-=dy
    cam.ortho_scale=max(max(abs(p.x) for p in projected),max(abs(p.y) for p in projected)*1.6)*2.22
    s.render.resolution_x=1440;s.render.resolution_y=900;s.render.resolution_percentage=100
    s.render.engine='CYCLES';s.cycles.samples=6;s.cycles.use_denoising=True
    s.world=bpy.data.worlds.new('Studio');s.world.use_nodes=True
    bg=s.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.94,.97,.99,1);bg.inputs[1].default_value=.79
    s.view_settings.view_transform='Standard'
    sun=bpy.data.lights.new('Sun','SUN');sun.energy=1.8;sun.angle=.11
    light=bpy.data.objects.new('Sun',sun);s.collection.objects.link(light)
    light.rotation_euler=Vector((.35,.4,-1)).to_track_quat('-Z','Y').to_euler()
    if name=='core':
        light.rotation_euler=Vector((1.6,.38,-1.05)).to_track_quat('-Z','Y').to_euler()
        sun.energy=2.75
        bg.inputs[1].default_value=.48
        s.cycles.samples=10
    bpy.ops.mesh.primitive_plane_add(size=2200,location=(0,0,min(v.z for v in pts)-.01))
    plane=bpy.context.object;plane.name='Studio floor'
    floor=bpy.data.materials.new('Off white');floor.diffuse_color=(.8,.824,.81,1);plane.data.materials.append(floor)
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                space=a.spaces.active;space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL';space.shading.show_cavity=True
                space.region_3d.view_distance=cam.ortho_scale*.7
                space.region_3d.view_location=center
                space.region_3d.view_rotation=camera.rotation_euler.to_quaternion()
                space.region_3d.view_perspective='ORTHO'
    bpy.data.texts.new('GC read me').write('Design credit · Gabriel Correa Soares. Project Giza reconstruction.\nPlay from frame zero to the end of the timeline. Requested pose sequence only, including failed cases. See the accompanying experiment notes for assumptions.\nRoot custom properties contain SI results and inputs. Rebuild with the JS source after parameter changes.\n')
    s['credit']='Gabriel Correa Soares / Project Giza · GC'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix('.blend')),compress=True)
    print('VERIFIED',name,len(objs),len(bpy.data.actions))
    s.render.resolution_percentage=86 if name in ['core','carrier'] else 48;s.render.filepath=str(folder.parent/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    if name=='core':
        s.frame_set(53)
        target=Vector((9.69,-106.62,5.43))
        camera.location=target+Vector((.37,-1,.69)).normalized()*460
        camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
        cam.ortho_scale=35
        s.render.filepath=str(folder.parent/'block-detail.png')
        s.render.resolution_percentage=80
        bpy.ops.render.render(write_still=True)
models=sorted(folder.glob('GC-*.glb'))
assert len(models)==6
for path in models:build(path)
