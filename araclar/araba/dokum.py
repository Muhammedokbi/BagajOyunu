# .blend içindeki parçaları oyun koordinatında npz'ye döker: x sol, y yukarı, z ileri; ön cam dibi eski arabayla çakışır
import sys, bpy, numpy as np, json
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=a[0], load_ui=False, use_scripts=False); dg=bpy.context.evaluated_depsgraph_get(); KAY=-0.27; out={}; mat=[]
for o in bpy.data.objects:
    if o.type!='MESH' or o.name in ('Cove','Ground'): continue
    e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); W=np.array(o.matrix_world); N=np.linalg.inv(W[:3,:3]).T
    v=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',v); v=v.reshape(-1,3)@W[:3,:3].T+W[:3,3]
    t=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('vertices',t); L=np.empty(len(m.loop_triangles)*3,np.int32); m.loop_triangles.foreach_get('loops',L); mi=np.empty(len(m.loop_triangles),np.int32); m.loop_triangles.foreach_get('material_index',mi)
    n=np.array([c.vector for c in m.corner_normals],np.float32)@N.T; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    g=lambda p:np.stack([-p[:,1],p[:,2],-p[:,0]],1); ad=[]
    for s in o.material_slots:
        if s.name not in mat: mat.append(s.name)
        ad.append(mat.index(s.name))
    P=g(v)+np.array([0,0,KAY],np.float32); T=t.reshape(-1,3); det=np.linalg.det(W[:3,:3])
    out[o.name+'|p']=P; out[o.name+'|t']=T; out[o.name+'|n']=g(n)[L].reshape(-1,3,3); out[o.name+'|m']=np.array(ad)[mi]; print(f'{o.name:16s} köşe {len(P):6d} üçgen {len(T):6d} x {P[:,0].min():.2f}..{P[:,0].max():.2f} y {P[:,1].min():.2f}..{P[:,1].max():.2f} z {P[:,2].min():.2f}..{P[:,2].max():.2f} det {det:.2f}'); e.to_mesh_clear()
M=[]
for ad in mat:
    m=bpy.data.materials[ad]; d={'ad':ad,'renk':[round(x,4) for x in m.diffuse_color],'metal':m.metallic,'puruz':m.roughness}
    nt=m.node_tree
    if nt:
        for q in nt.nodes:
            if q.type=='BSDF_PRINCIPLED':
                for k in ('Base Color','Metallic','Roughness','Emission Color','Emission Strength','Transmission Weight','Alpha','Coat Weight','IOR'):
                    i=q.inputs.get(k)
                    if i is None: continue
                    x=i.default_value; d[k]=[round(z,4) for z in x] if hasattr(x,'__len__') else round(x,4)
                    if i.is_linked: d[k+'*']=i.links[0].from_node.type+':'+i.links[0].from_node.name
    M.append(d); print(json.dumps(d,ensure_ascii=False))
np.savez(a[1],**out); json.dump(M,open(a[1].replace('.npz','.json'),'w'),ensure_ascii=False)
